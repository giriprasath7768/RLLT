import json
import logging
import os
import traceback
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.database import engine, get_db
from app.db.models import Base  # Ensure all models are loaded

logger = logging.getLogger(__name__)


async def _run_safe_ddl(conn, ddl: str):
    """Execute a DDL statement inside its own savepoint so one failure never poisons the transaction."""
    try:
        async with conn.begin_nested():
            await conn.execute(text(ddl))
    except Exception:
        pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Programmatically ensure columns exist on existing PostgreSQL volumes (each in its own savepoint)
        for col_def in [
            "name VARCHAR",
            "address VARCHAR",
            "mobile_number VARCHAR",
            "dob TIMESTAMPTZ",
            "gender VARCHAR",
            "category VARCHAR",
            "stage VARCHAR",
            "enrollment_number VARCHAR",
            "activation_email_sent BOOLEAN DEFAULT FALSE",
            "assessment_status VARCHAR DEFAULT 'pending'",
            "assessment_marks DOUBLE PRECISION",
            "group_id UUID",
            "location_id UUID",
            "theme_config JSON",
            "created_at TIMESTAMPTZ DEFAULT NOW()",
        ]:
            await _run_safe_ddl(conn, f"ALTER TABLE users ADD COLUMN IF NOT EXISTS {col_def};")

        await _run_safe_ddl(conn, "ALTER TABLE books ADD COLUMN IF NOT EXISTS category VARCHAR;")

        # Ensure user_id, location, date, time columns exist on all chart mapping tables
        for tbl in [
            "chart_mappings",
            "vcard_mappings",
            "oil_chart_mappings",
            "seven_tnt_chart_mappings",
            "seven_tnt_day_cycle_chart_mappings",
        ]:
            for col_def in [
                "user_id UUID",
                "location VARCHAR",
                "date VARCHAR",
                "time VARCHAR",
            ]:
                await _run_safe_ddl(conn, f"ALTER TABLE {tbl} ADD COLUMN IF NOT EXISTS {col_def};")
    yield

app = FastAPI(title="Media Platform API", lifespan=lifespan)

from app.api.websockets import manager


def _build_cors_headers(request: Request) -> dict:
    origin = request.headers.get("origin")
    if origin:
        return {
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "true",
            "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
            "Access-Control-Allow-Headers": request.headers.get("access-control-request-headers", "*"),
            "Vary": "Origin",
        }
    return {}


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Ensure unhandled exceptions always return JSON WITH CORS headers instead of opaque browser CORS errors."""
    logger.error("Unhandled exception on %s %s: %s\n%s", request.method, request.url.path, exc, traceback.format_exc())
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {str(exc)}"},
        headers=_build_cors_headers(request),
    )


class BroadcastUpdateMiddleware:
    """Pure ASGI middleware (avoids Starlette BaseHTTPMiddleware exception/CORS bugs)."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        method = scope.get("method", "")
        path = scope.get("path", "")
        status_code = 500

        async def send_wrapper(message):
            nonlocal status_code
            if message["type"] == "http.response.start":
                status_code = message.get("status", 500)
            await send(message)

        await self.app(scope, receive, send_wrapper)

        if method in ("POST", "PUT", "DELETE", "PATCH") and 200 <= status_code < 300:
            if not path.startswith("/api/auth"):
                try:
                    await manager.broadcast(json.dumps({
                        "type": "data_updated",
                        "method": method,
                        "path": path,
                    }))
                except Exception:
                    pass


class FallbackCORSMiddleware:
    """Outermost pure ASGI guard ensuring CORS headers are present even if an inner error occurs."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        headers_dict = {k.decode("latin-1").lower(): v.decode("latin-1") for k, v in scope.get("headers", [])}
        origin = headers_dict.get("origin")

        async def send_with_cors(message):
            if message["type"] == "http.response.start" and origin:
                raw_headers = list(message.get("headers", []))
                existing_keys = {k.decode("latin-1").lower() for k, _ in raw_headers}
                if "access-control-allow-origin" not in existing_keys:
                    raw_headers.append((b"access-control-allow-origin", origin.encode("latin-1")))
                if "access-control-allow-credentials" not in existing_keys:
                    raw_headers.append((b"access-control-allow-credentials", b"true"))
                if "vary" not in existing_keys:
                    raw_headers.append((b"vary", b"Origin"))
                message = {**message, "headers": raw_headers}
            await send(message)

        try:
            await self.app(scope, receive, send_with_cors)
        except Exception as exc:
            logger.error("Outer ASGI exception on %s: %s\n%s", scope.get("path"), exc, traceback.format_exc())
            resp_headers = []
            if origin:
                resp_headers = [
                    (b"access-control-allow-origin", origin.encode("latin-1")),
                    (b"access-control-allow-credentials", b"true"),
                    (b"vary", b"Origin"),
                ]
            body = json.dumps({"detail": f"Internal server error: {str(exc)}"}).encode("utf-8")
            resp_headers.extend([
                (b"content-type", b"application/json"),
                (b"content-length", str(len(body)).encode("latin-1")),
            ])
            await send({"type": "http.response.start", "status": 500, "headers": resp_headers})
            await send({"type": "http.response.body", "body": body})


app.add_middleware(BroadcastUpdateMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

app.add_middleware(FallbackCORSMiddleware)

from app.api.auth import router as auth_router
from app.api.locations import router as locations_router
from app.api.admins import router as admins_router
from app.api.leaders import router as leaders_router
from app.api.students import router as students_router
from app.api.profile import router as profile_router
from app.api.assessments import router as assessments_router
from app.api.books import router as books_router
from app.api.chapters import router as chapters_router
from app.api.rllt import router as rllt_router
from app.api.charts import router as charts_router
from app.api.vcards import router as vcards_router
from app.api.contents import router as contents_router
from app.api.seven_tnt_contents import router as seven_tnt_contents_router
from app.api.oils import router as oils_router
from app.api.assignments import router as assignments_router
from app.api.documents import router as documents_router
from app.api.ttom_users import router as ttom_users_router
from app.api.shema_users import router as shema_users_router
from app.api.seven_tnt_charts import router as seven_tnt_charts_router
from app.api.seven_tnt_daycycle_charts import router as seven_tnt_daycycle_charts_router
from app.api.screen_recorder import router as screen_recorder_router
from app.api.images import router as images_router
from app.api.classroom import router as classroom_router
from app.api.websockets import router as websockets_router
from app.api.highlights import router as highlights_router
from app.api.isi import router as isi_router

app.include_router(auth_router, prefix="/api", tags=["auth"])
app.include_router(profile_router, prefix="/api/profile", tags=["profile"])
app.include_router(locations_router, prefix="/api", tags=["locations"])
app.include_router(admins_router, prefix="/api/admins", tags=["admins"])
app.include_router(leaders_router, prefix="/api/leaders", tags=["leaders"])
app.include_router(students_router, prefix="/api/students", tags=["students"])
app.include_router(assessments_router, prefix="/api/assessments", tags=["assessments"])
app.include_router(books_router, prefix="/api/books", tags=["books"])
app.include_router(chapters_router, prefix="/api/chapters", tags=["chapters"])
app.include_router(rllt_router, prefix="/api/rllt_lookup", tags=["rllt_lookup"])
app.include_router(charts_router, prefix="/api/charts", tags=["charts"])
app.include_router(vcards_router, prefix="/api/vcards", tags=["vcards"])
app.include_router(contents_router, prefix="/api/contents", tags=["contents"])
app.include_router(seven_tnt_contents_router, prefix="/api/seven-tnt-contents", tags=["seven_tnt_contents"])
app.include_router(oils_router, prefix="/api/oils", tags=["oils"])
app.include_router(assignments_router, prefix="/api/assignments", tags=["assignments"])
app.include_router(documents_router, prefix="/api/documents", tags=["documents"])
app.include_router(ttom_users_router, prefix="/api/ttom_users", tags=["ttom_users"])
app.include_router(shema_users_router, prefix="/api/shema_users", tags=["shema_users"])
app.include_router(seven_tnt_charts_router, prefix="/api/seven_tnt_charts", tags=["seven_tnt_charts"])
app.include_router(seven_tnt_daycycle_charts_router, prefix="/api/seven_tnt_daycycle_charts", tags=["seven_tnt_daycycle_charts"])
app.include_router(screen_recorder_router, prefix="/api/screen-recorder", tags=["screen_recorder"])
app.include_router(images_router, prefix="/api/images", tags=["images"])
app.include_router(classroom_router, prefix="/api/classroom", tags=["classroom"])
app.include_router(websockets_router, prefix="/api", tags=["websockets"])
app.include_router(highlights_router, prefix="/api/highlights", tags=["highlights"])
app.include_router(isi_router, prefix="/api/isi", tags=["isi"])

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/api/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Mount static folder for classroom submissions
STATIC_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "static")
os.makedirs(STATIC_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "Media Platform API"}

@app.get("/health/smtp")
async def smtp_health_check():
    import asyncio
    from app.services.email_service import diagnose_smtp_connectivity
    return await asyncio.to_thread(diagnose_smtp_connectivity)

@app.get("/debug_db")
async def debug_db(db: AsyncSession = Depends(get_db)):
    try:
        # Check connection
        await db.execute(text("SELECT 1"))
        
        # Check tables in public schema
        result = await db.execute(text(
            "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
        ))
        tables = [row[0] for row in result.fetchall()]
        
        return {
            "status": "connected",
            "tables": tables,
            "database_url": "Configured" # Don't leak actual credentials if possible
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "traceback": "Check server logs"
        }
