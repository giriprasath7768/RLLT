import errno
import smtplib
import socket
import ssl
import time
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.utils import formataddr, formatdate, make_msgid
import logging
from app.core.config import settings

logger = logging.getLogger(__name__)

_LAST_EMAIL_RESULT = {
    "timestamp": None,
    "to": None,
    "label": None,
    "success": None,
    "error": None,
}


def _connect_prefer_ipv4(host, port, timeout, source_address=None):
    """Connect preferring IPv4 and never letting an IPv6 ENETUNREACH mask the real IPv4 error."""
    seen = set()
    ipv4_errors = []
    ipv6_errors = []

    for family in (socket.AF_INET, socket.AF_INET6):
        try:
            addrs = socket.getaddrinfo(host, port, family, socket.SOCK_STREAM)
        except OSError as e:
            if family == socket.AF_INET:
                ipv4_errors.append(f"DNS({host}): {e}")
            else:
                ipv6_errors.append(f"DNS6({host}): {e}")
            continue

        for af, socktype, proto, canonname, sa in addrs:
            key = (af, sa[0], sa[1])
            if key in seen:
                continue
            seen.add(key)
            sock = None
            try:
                sock = socket.socket(af, socktype, proto)
                if timeout is not None and timeout is not socket._GLOBAL_DEFAULT_TIMEOUT:
                    sock.settimeout(timeout)
                if source_address:
                    sock.bind(source_address)
                sock.connect(sa)
                return sock
            except OSError as e:
                if sock is not None:
                    sock.close()
                entry = f"{sa[0]}:{sa[1]} -> {e}"
                if af == socket.AF_INET:
                    ipv4_errors.append(entry)
                else:
                    ipv6_errors.append(entry)

    # Prefer reporting IPv4 errors so Docker's lack of IPv6 routing (Errno 101) doesn't hide the real cause
    if ipv4_errors:
        raise OSError(f"IPv4 connect failed ({'; '.join(ipv4_errors[:3])})")
    if ipv6_errors:
        raise OSError(f"IPv6 connect failed ({'; '.join(ipv6_errors[:3])})")
    raise OSError(f"Could not resolve {host}:{port}")


class _IPv4SMTP(smtplib.SMTP):
    """SMTP subclass that prefers IPv4 to avoid Docker IPv6 connection drops/timeouts."""

    def _get_socket(self, host, port, timeout):
        return _connect_prefer_ipv4(host, port, timeout, self.source_address)


class _IPv4SMTP_SSL(smtplib.SMTP_SSL):
    """SMTP_SSL subclass that prefers IPv4 to avoid Docker IPv6 connection drops/timeouts."""

    def _get_socket(self, host, port, timeout):
        sock = _connect_prefer_ipv4(host, port, timeout, self.source_address)
        try:
            return self.context.wrap_socket(sock, server_hostname=self._host)
        except Exception:
            sock.close()
            raise


def _create_ssl_context(verify: bool = True) -> ssl.SSLContext:
    """Build TLS context. Uses custom CA bundle or certifi when verify=True;
    falls back to unverified TLS when verify=False (for hosts with Antivirus/Corporate SSL-inspection proxies)."""
    if not verify:
        ctx = ssl.create_default_context()
        ctx.check_hostname = False
        ctx.verify_mode = ssl.CERT_NONE
        return ctx

    custom_ca = (getattr(settings, "SMTP_CA_BUNDLE", "") or "").strip()
    if custom_ca:
        try:
            return ssl.create_default_context(cafile=custom_ca)
        except Exception as e:
            logger.warning("Failed to load SMTP_CA_BUNDLE '%s': %s; falling back to certifi", custom_ca, e)

    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


def _is_cert_verify_error(exc: Exception) -> bool:
    if isinstance(exc, ssl.SSLCertVerificationError):
        return True
    msg = str(exc).lower()
    return (
        "certificate_verify_failed" in msg
        or "self-signed certificate" in msg
        or "self signed certificate" in msg
        or "unable to get local issuer certificate" in msg
    )


def _open_authenticated_smtp(host: str, port: int, verify_tls: bool = True, timeout: int = 10):
    context = _create_ssl_context(verify=verify_tls)
    if int(port) == 465:
        server = _IPv4SMTP_SSL(host, 465, timeout=timeout, context=context)
        server.ehlo()
    else:
        server = _IPv4SMTP(host, int(port), timeout=timeout)
        server.ehlo()
        server.starttls(context=context)
        server.ehlo()
    server.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
    return server


def diagnose_smtp_connectivity(test_login: bool = True) -> dict:
    """Quick non-intrusive diagnostic checking DNS, HTTPS (443), and SMTP (587/465) reachability."""
    host = settings.SMTP_HOST
    info = {
        "smtp_host": host,
        "smtp_port": int(settings.SMTP_PORT),
        "https_fallback_configured": bool(
            getattr(settings, "RESEND_API_KEY", "")
            or getattr(settings, "BREVO_API_KEY", "")
            or getattr(settings, "EMAIL_WEBHOOK_URL", "")
        ),
        "ipv4_addresses": [],
        "tcp_443_reachable": False,
        "tcp_587_reachable": False,
        "tcp_465_reachable": False,
        "diagnosis": "",
    }
    try:
        addrs = socket.getaddrinfo(host, int(settings.SMTP_PORT), socket.AF_INET, socket.SOCK_STREAM)
        info["ipv4_addresses"] = sorted({a[4][0] for a in addrs})
    except Exception as e:
        info["dns_error"] = str(e)

    def _probe(target_host: str, target_port: int):
        try:
            s = _connect_prefer_ipv4(target_host, target_port, timeout=4)
            s.close()
            return True, None
        except Exception as e:
            return False, str(e)

    info["tcp_443_reachable"], info["tcp_443_error"] = _probe("gmail.com", 443)
    info["tcp_587_reachable"], info["tcp_587_error"] = _probe(host, 587)
    info["tcp_465_reachable"], info["tcp_465_error"] = _probe(host, 465)

    # Mask SMTP username for safe browser inspection (never expose password)
    user = (settings.SMTP_USERNAME or "").strip()
    if "@" in user:
        local, dom = user.split("@", 1)
        info["smtp_username_masked"] = f"{local[:3]}***@{dom}"
    else:
        info["smtp_username_masked"] = user[:3] + "***" if user else "(empty)"
    info["using_placeholder_credentials"] = (
        user in ("", "your_gmail@gmail.com")
        or (settings.SMTP_PASSWORD or "").strip() in ("", "your_app_password")
    )

    # Test actual SMTP TLS + Login without sending an email
    info["smtp_login_ok"] = False
    info["smtp_tls_mode"] = None
    info["smtp_login_error"] = None
    if test_login and (info["tcp_587_reachable"] or info["tcp_465_reachable"]):
        try:
            s = _open_authenticated_smtp(host, int(settings.SMTP_PORT), verify_tls=True, timeout=10)
            s.quit()
            info["smtp_login_ok"] = True
            info["smtp_tls_mode"] = "verified"
        except Exception as login_err:
            if _is_cert_verify_error(login_err) and getattr(settings, "SMTP_ALLOW_UNVERIFIED_TLS_FALLBACK", True):
                try:
                    s = _open_authenticated_smtp(host, int(settings.SMTP_PORT), verify_tls=False, timeout=10)
                    s.quit()
                    info["smtp_login_ok"] = True
                    info["smtp_tls_mode"] = "unverified_proxy_fallback"
                    info["smtp_login_warning"] = f"Strict TLS failed ({login_err}); connected via unverified TLS fallback."
                except Exception as fallback_err:
                    info["smtp_login_error"] = str(fallback_err)
            else:
                info["smtp_login_error"] = str(login_err)

    info["last_email_result"] = dict(_LAST_EMAIL_RESULT)

    if info["smtp_login_ok"]:
        info["diagnosis"] = "SMTP ports reachable and Gmail/SMTP login succeeded."
    elif info["tcp_587_reachable"] or info["tcp_465_reachable"]:
        info["diagnosis"] = (
            f"SMTP ports are reachable, but TLS/Login failed: {info['smtp_login_error']}. "
            "Check SMTP_USERNAME / SMTP_PASSWORD (Gmail App Password) in backend/.env."
        )
    elif info["tcp_443_reachable"]:
        info["diagnosis"] = (
            "Container has internet access (HTTPS port 443 works), but outbound SMTP ports 587 & 465 are "
            "blocked by your firewall, ISP, VPN, or cloud provider. Open outbound TCP 587/465 or set "
            "BREVO_API_KEY, RESEND_API_KEY, or EMAIL_WEBHOOK_URL to send email over HTTPS port 443."
        )
    else:
        info["diagnosis"] = (
            "Docker container cannot reach the external internet at all (ports 443, 587, and 465 unreachable). "
            "Check Docker network routing, VPN interference, DNS, or host firewall/IP forwarding."
        )
    return info


def _send_via_https_fallback(to_email: str, subject: str, html_body: str, plain_body: str = "") -> bool:
    """Optional HTTPS (port 443) email delivery for hosts/clouds that block outbound SMTP ports 587/465."""
    resend_key = (getattr(settings, "RESEND_API_KEY", "") or "").strip()
    brevo_key = (getattr(settings, "BREVO_API_KEY", "") or "").strip()
    webhook_url = (getattr(settings, "EMAIL_WEBHOOK_URL", "") or "").strip()

    if not (resend_key or brevo_key or webhook_url):
        return False

    try:
        import httpx
    except Exception as e:
        logger.error("httpx unavailable for HTTPS email fallback: %s", e)
        return False

    if brevo_key:
        try:
            resp = httpx.post(
                "https://api.brevo.com/v3/smtp/email",
                headers={"api-key": brevo_key, "content-type": "application/json"},
                json={
                    "sender": {"name": "RLLT Media Platform", "email": settings.MAIL_FROM},
                    "to": [{"email": to_email}],
                    "subject": subject,
                    "htmlContent": html_body,
                    **({"textContent": plain_body} if plain_body else {}),
                },
                timeout=15.0,
            )
            if 200 <= resp.status_code < 300:
                logger.info("Sent email to %s via Brevo HTTPS API (port 443)", to_email)
                return True
            logger.error("Brevo HTTPS email failed (%s): %s", resp.status_code, resp.text[:300])
        except Exception as e:
            logger.error("Brevo HTTPS email exception: %s", e)

    if resend_key:
        try:
            resp = httpx.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {resend_key}", "Content-Type": "application/json"},
                json={
                    "from": f"RLLT Media Platform <{settings.MAIL_FROM}>",
                    "to": [to_email],
                    "subject": subject,
                    "html": html_body,
                    **({"text": plain_body} if plain_body else {}),
                },
                timeout=15.0,
            )
            if 200 <= resp.status_code < 300:
                logger.info("Sent email to %s via Resend HTTPS API (port 443)", to_email)
                return True
            logger.error("Resend HTTPS email failed (%s): %s", resp.status_code, resp.text[:300])
        except Exception as e:
            logger.error("Resend HTTPS email exception: %s", e)

    if webhook_url:
        try:
            resp = httpx.post(
                webhook_url,
                json={
                    "to": to_email,
                    "from": settings.MAIL_FROM,
                    "subject": subject,
                    "html": html_body,
                    "text": plain_body,
                },
                follow_redirects=True,
                timeout=15.0,
            )
            if 200 <= resp.status_code < 300:
                logger.info("Sent email to %s via EMAIL_WEBHOOK_URL (HTTPS port 443)", to_email)
                return True
            logger.error("Webhook email failed (%s): %s", resp.status_code, resp.text[:300])
        except Exception as e:
            logger.error("Webhook email exception: %s", e)

    return False


def _get_smtp_server():
    """Initializes and returns an SMTP connection with IPv4 preference, certifi CA verification,
    automatic unverified-TLS fallback for antivirus/corporate SSL-inspection proxies, and port 465 fallback."""
    allow_unverified = bool(getattr(settings, "SMTP_ALLOW_UNVERIFIED_TLS_FALLBACK", True))
    last_error = None
    saw_cert_error = False

    # 1. Try strict verified TLS first on configured port
    for attempt in range(1, 3):
        try:
            return _open_authenticated_smtp(settings.SMTP_HOST, int(settings.SMTP_PORT), verify_tls=True, timeout=10)
        except Exception as e:
            last_error = e
            logger.warning("SMTP connect attempt %d/2 on %s:%s failed: %s", attempt, settings.SMTP_HOST, settings.SMTP_PORT, e)
            if _is_cert_verify_error(e):
                saw_cert_error = True
                break
            time.sleep(0.5 * attempt)

    # 2. If host Antivirus/Corporate SSL proxy injected a self-signed cert into the TLS chain,
    #    retry over encrypted TLS without strict CA chain verification
    if saw_cert_error and allow_unverified:
        logger.warning(
            "Detected self-signed/intercepted TLS certificate on %s:%s (likely host antivirus or corporate proxy). "
            "Retrying SMTP with unverified TLS fallback...",
            settings.SMTP_HOST,
            settings.SMTP_PORT,
        )
        try:
            server = _open_authenticated_smtp(settings.SMTP_HOST, int(settings.SMTP_PORT), verify_tls=False, timeout=10)
            logger.info("Connected to SMTP server on %s:%s via unverified TLS fallback", settings.SMTP_HOST, settings.SMTP_PORT)
            return server
        except Exception as e:
            last_error = e
            logger.warning("SMTP unverified TLS fallback on %s:%s failed: %s", settings.SMTP_HOST, settings.SMTP_PORT, e)

    # 3. Fallback to implicit SSL on port 465 (try verified first, then unverified if cert error)
    if int(settings.SMTP_PORT) != 465:
        for verify_mode in ([False] if (saw_cert_error and allow_unverified) else [True, False] if allow_unverified else [True]):
            try:
                server = _open_authenticated_smtp(settings.SMTP_HOST, 465, verify_tls=verify_mode, timeout=10)
                logger.info(
                    "Connected to SMTP server via SSL fallback on port 465 (verify_tls=%s)",
                    verify_mode,
                )
                return server
            except Exception as e:
                last_error = e
                logger.error("SMTP SSL fallback on port 465 (verify_tls=%s) failed: %s", verify_mode, e)
                if not _is_cert_verify_error(e):
                    break

    diag = diagnose_smtp_connectivity(test_login=False)
    logger.error("Failed to connect to SMTP server after retries: %s | Diagnosis: %s", last_error, diag["diagnosis"])
    return None

def _build_reset_email_html(reset_url: str) -> str:
    """Build a professional HTML email body for password reset."""
    return f"""\
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
</head>
<body style="margin:0;padding:0;background-color:#0a1929;font-family:'Segoe UI',Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0a1929;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color:#0d2137;border-radius:16px;">
          <tr>
            <td style="padding:40px;text-align:center;">
              <h1 style="color:#cca673;">MEDIA PLATFORM</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <h2 style="color:#ffffff;">Password Reset</h2>
              <p style="color:#b8c6d3;">Click the button below to create a new password. Valid for 15 minutes.</p>
              <a href="{reset_url}" style="display:inline-block;padding:14px 40px;background-color:#cca673;font-weight:700;color:#0a1929;text-decoration:none;">RESET PASSWORD</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

def _build_admin_creation_email_html(name: str, password: str, email: str) -> str:
    """Build a professional HTML email body for new Admin creation."""
    return f"""\
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
</head>
<body style="margin:0;padding:0;background-color:#0a1929;font-family:'Segoe UI',Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0a1929;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color:#0d2137;border-radius:16px;">
          <tr>
            <td style="padding:40px;text-align:center;">
              <h1 style="color:#cca673;">MEDIA PLATFORM</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <h2 style="color:#ffffff;">Welcome, {name}!</h2>
              <p style="color:#b8c6d3;">Your new administrator account has been successfully created.</p>
              <p style="color:#ffffff;"><strong>Email/Username:</strong> {email}</p>
              <p style="color:#ffffff;"><strong>Temporary Password:</strong> <span style="color:#cca673;font-size:16px;">{password}</span></p>
              <br>
              <a href="{settings.FRONTEND_URL}" style="display:inline-block;padding:14px 40px;background-color:#cca673;font-weight:700;color:#0a1929;text-decoration:none;">LOGIN TO PORTAL</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

def _dispatch_mime_message(msg: MIMEMultipart, to_email: str, label: str) -> bool:
    """Send a prepared MIMEMultipart message via SMTP with automatic HTTPS (port 443) fallback."""
    if not msg.get("Date"):
        msg["Date"] = formatdate(localtime=True)
    if not msg.get("Message-ID"):
        msg["Message-ID"] = make_msgid()

    # Extract subject/html/plain in case HTTPS fallback is needed
    subject = str(msg.get("Subject") or "")
    html_body = ""
    plain_body = ""
    for part in msg.walk():
        ctype = part.get_content_type()
        if ctype == "text/html" and not html_body:
            payload = part.get_payload(decode=True)
            if payload:
                html_body = payload.decode("utf-8", errors="replace")
        elif ctype == "text/plain" and not plain_body:
            payload = part.get_payload(decode=True)
            if payload:
                plain_body = payload.decode("utf-8", errors="replace")

    last_err = None
    for send_attempt in range(1, 3):
        server = _get_smtp_server()
        if not server:
            last_err = "SMTP connection/login failed (check server logs or /health/smtp)"
            break
        try:
            refused = server.sendmail(settings.MAIL_FROM, [to_email], msg.as_string())
            try:
                server.quit()
            except Exception:
                pass
            if refused:
                logger.error("%s email refused for %s: %s", label, to_email, refused)
                _LAST_EMAIL_RESULT.update({
                    "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                    "to": to_email,
                    "label": label,
                    "success": False,
                    "error": f"Refused: {refused}",
                })
                return False
            logger.info("%s email sent to %s", label, to_email)
            _LAST_EMAIL_RESULT.update({
                "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                "to": to_email,
                "label": label,
                "success": True,
                "error": None,
            })
            return True
        except Exception as e:
            last_err = str(e)
            logger.warning("Attempt %d to send %s email to %s failed: %s", send_attempt, label, to_email, e)
            try:
                server.close()
            except Exception:
                pass
            time.sleep(0.5)

    # Automatic fallback to HTTPS port 443 API if configured (bypasses SMTP 587/465 blocks)
    if _send_via_https_fallback(to_email, subject, html_body, plain_body):
        _LAST_EMAIL_RESULT.update({
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "to": to_email,
            "label": label,
            "success": True,
            "error": None,
        })
        return True

    _LAST_EMAIL_RESULT.update({
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "to": to_email,
        "label": label,
        "success": False,
        "error": last_err,
    })
    logger.error("Failed to send %s email to %s", label, to_email)
    return False


def send_password_reset_email(to_email: str, reset_url: str) -> bool:
    """Send a password-reset email via generic SMTP."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Password Reset – Media Platform"
    msg["From"] = settings.MAIL_FROM
    msg["To"] = to_email

    html_body = _build_reset_email_html(reset_url)
    msg.attach(MIMEText(html_body, "html"))

    return _dispatch_mime_message(msg, to_email, "Password-reset")


def send_admin_creation_email(to_email: str, name: str, password: str) -> bool:
    """Send a welcome email with credentials to a new Admin via generic SMTP."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Your Admin Account Created – Media Platform"
    msg["From"] = settings.MAIL_FROM
    msg["To"] = to_email

    html_body = _build_admin_creation_email_html(name, password, to_email)
    msg.attach(MIMEText(html_body, "html"))

    return _dispatch_mime_message(msg, to_email, "Admin creation")

def _build_leader_creation_email_html(name: str, password: str, email: str) -> str:
    """Build a professional HTML email body for new Leader creation."""
    return f"""\
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
</head>
<body style="margin:0;padding:0;background-color:#0a1929;font-family:'Segoe UI',Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0a1929;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color:#0d2137;border-radius:16px;">
          <tr>
            <td style="padding:40px;text-align:center;">
              <h1 style="color:#cca673;">MEDIA PLATFORM</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <h2 style="color:#ffffff;">Welcome, {name}!</h2>
              <p style="color:#b8c6d3;">Your new leader account has been successfully created.</p>
              <p style="color:#ffffff;"><strong>Email/Username:</strong> {email}</p>
              <p style="color:#ffffff;"><strong>Temporary Password:</strong> <span style="color:#cca673;font-size:16px;">{password}</span></p>
              <br>
              <a href="{settings.FRONTEND_URL}" style="display:inline-block;padding:14px 40px;background-color:#cca673;font-weight:700;color:#0a1929;text-decoration:none;">LOGIN TO PORTAL</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

def send_leader_creation_email(to_email: str, name: str, password: str) -> bool:
    """Send a welcome email with credentials to a new Leader via generic SMTP."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Your Leader Account Created – Media Platform"
    msg["From"] = settings.MAIL_FROM
    msg["To"] = to_email

    html_body = _build_leader_creation_email_html(name, password, to_email)
    msg.attach(MIMEText(html_body, "html"))

    return _dispatch_mime_message(msg, to_email, "Leader creation")

def _build_student_creation_email_html(name: str, enrollment: str, password: str, email: str) -> str:
    """Build a professional HTML email body for new Student creation."""
    return f"""\
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
</head>
<body style="margin:0;padding:0;background-color:#0a1929;font-family:'Segoe UI',Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0a1929;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color:#0d2137;border-radius:16px;">
          <tr>
            <td style="padding:40px;text-align:center;">
              <h1 style="color:#cca673;">MEDIA PLATFORM</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <h2 style="color:#ffffff;">Welcome to the Platform, {name}!</h2>
              <p style="color:#b8c6d3;">Your student account has been officially registered.</p>
              <p style="color:#ffffff;"><strong>Email:</strong> {email}</p>
              <p style="color:#ffffff;"><strong>Enrollment Number:</strong> {enrollment}</p>
              <p style="color:#ffffff;"><strong>Temporary Password:</strong> <span style="color:#cca673;font-size:16px;">{password}</span></p>
              <br>
              <a href="{settings.FRONTEND_URL}" style="display:inline-block;padding:14px 40px;background-color:#cca673;font-weight:700;color:#0a1929;text-decoration:none;">LOGIN TO PORTAL</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""

def send_student_activation_email(to_email: str, name: str, enrollment: str, password: str) -> bool:
    """Send student activation email via generic SMTP using plain-text + stylized HTML."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Welcome - Your Student Account is Ready"
    msg["From"] = formataddr(("RLLT Media Platform", settings.MAIL_FROM))
    msg["To"] = to_email

    plain_body = (
        f"Welcome to the RLLT Media Platform, {name}!\n\n"
        f"Your student account has been officially registered.\n"
        f"Email: {to_email}\n"
        f"Enrollment Number: {enrollment}\n"
        f"Temporary Password: {password}\n\n"
        f"Login Portal: {settings.FRONTEND_URL}\n"
    )
    html_body = _build_student_creation_email_html(name, enrollment, password, to_email)
    msg.attach(MIMEText(plain_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    return _dispatch_mime_message(msg, to_email, "Student activation")


def _build_shema_registration_email_html(name: str, email: str, mobile_number: str, password: str) -> str:
    """Build a professional HTML email body for new SHEMA Registration."""
    return f"""\
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
</head>
<body style="margin:0;padding:0;background-color:#0a1929;font-family:'Segoe UI',Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0a1929;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="background-color:#0d2137;border-radius:16px;">
          <tr>
            <td style="padding:40px;text-align:center;">
              <h1 style="color:#cca673;">MEDIA PLATFORM – SHEMA</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <h2 style="color:#ffffff;">Welcome, {name}!</h2>
              <p style="color:#b8c6d3;">Your SHEMA account has been successfully registered.</p>
              <p style="color:#ffffff;"><strong>Email ID:</strong> {email}</p>
              <p style="color:#ffffff;"><strong>Mobile Number:</strong> {mobile_number}</p>
              <p style="color:#ffffff;"><strong>Generated Password:</strong> <span style="color:#cca673;font-size:16px;font-weight:700;">{password}</span></p>
              <br>
              <a href="{settings.FRONTEND_URL}" style="display:inline-block;padding:14px 40px;background-color:#cca673;font-weight:700;color:#0a1929;text-decoration:none;border-radius:6px;">LOGIN TO PORTAL</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def send_shema_registration_email(to_email: str, name: str, mobile_number: str, password: str) -> bool:
    """Send welcome email with generated password to a newly registered SHEMA user."""
    msg = MIMEMultipart("alternative")
    msg["Subject"] = "Welcome to SHEMA – Your Account Credentials"
    msg["From"] = settings.MAIL_FROM
    msg["To"] = to_email

    html_body = _build_shema_registration_email_html(name, to_email, mobile_number, password)
    msg.attach(MIMEText(html_body, "html"))

    return _dispatch_mime_message(msg, to_email, "SHEMA registration")
