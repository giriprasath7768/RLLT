from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete
from sqlalchemy.orm import selectinload
from sqlalchemy.dialects.postgresql import insert
import uuid
import os
import re
import shutil
import tempfile
import zipfile
import sys
from typing import Optional, List
import json

from app.db.database import get_db
from app.db.models import Content, Book, Chapter
from app.schemas.content import BulkContentRequest

router = APIRouter()

UPLOAD_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac", ".wma", ".opus"}
VIDEO_EXTENSIONS = {".mp4", ".mov", ".webm", ".mkv", ".avi", ".m4v"}
PDF_EXTENSIONS = {".pdf"}

# Common Bible book short-code aliases -> canonical English book names (uppercase)
BOOK_SHORT_ALIASES = {
    "GEN": "GENESIS", "GE": "GENESIS", "GN": "GENESIS",
    "EXO": "EXODUS", "EX": "EXODUS", "EXOD": "EXODUS",
    "LEV": "LEVITICUS", "LE": "LEVITICUS", "LV": "LEVITICUS",
    "NUM": "NUMBERS", "NU": "NUMBERS", "NM": "NUMBERS",
    "DEU": "DEUTERONOMY", "DEUT": "DEUTERONOMY", "DT": "DEUTERONOMY",
    "JOS": "JOSHUA", "JOSH": "JOSHUA",
    "JDG": "JUDGES", "JUDG": "JUDGES", "JG": "JUDGES", "JUD": "JUDGUS",
    "RUT": "RUTH", "RUTH": "RUTH", "RU": "RUTH",
    "1SA": "1 SAMUEL", "1SAM": "1 SAMUEL", "1SM": "1 SAMUEL",
    "2SA": "2 SAMUEL", "2SAM": "2 SAMUEL", "2SM": "2 SAMUEL",
    "1KI": "1 KINGS", "1KIN": "1 KINGS", "1KGS": "1 KINGS",
    "2KI": "2 KINGS", "2KIN": "2 KINGS", "2KGS": "2 KINGS",
    "1CH": "1 CHRONICLES", "1CHR": "1 CHRONICLES",
    "2CH": "2 CHRONICLES", "2CHR": "2 CHRONICLES",
    "EZR": "EZRA", "EZRA": "EZRA",
    "NEH": "NEHEMIAH", "NE": "NEHEMIAH",
    "EST": "ESTHER", "ESTH": "ESTHER",
    "JOB": "JOB", "JB": "JOB",
    "PSA": "PSALMS", "PS": "PSALMS", "PSALM": "PSALMS", "PSALMS": "PSALMS",
    "PRO": "PROVERBS", "PROV": "PROVERBS", "PR": "PROVERBS",
    "ECC": "ECCLESIASTES", "ECCL": "ECCLESIASTES", "EC": "ECCLESIASTES",
    "SOS": "SONG OF SOLOMON", "SON": "SONG OF SOLOMON", "SNG": "SONG OF SOLOMON", "SONG": "SONG OF SOLOMON",
    "ISA": "ISAIAH", "IS": "ISAIAH",
    "JER": "JEREMIAH", "JE": "JEREMIAH",
    "LAM": "LAMENTATIONS", "LA": "LAMENTATIONS",
    "EZE": "EZEKIEL", "EZEK": "EZEKIEL", "EZK": "EZEKIEL",
    "DAN": "DANIEL", "DA": "DANIEL",
    "HOS": "HOSEA", "HO": "HOSEA",
    "JOE": "JOEL", "JOEL": "JOEL", "JL": "JOEL",
    "AMO": "AMOS", "AMOS": "AMOS", "AM": "AMOS",
    "OBA": "OBADIAH", "OBAD": "OBADIAH", "OB": "OBADIAH",
    "JON": "JONAH", "JNH": "JONAH",
    "MIC": "MICAH", "MI": "MICAH",
    "NAH": "NAHUM", "NAM": "NAHUM", "NA": "NAHUM",
    "HAB": "HABAKKUK", "HB": "HABAKKUK",
    "ZEP": "ZEPHANIAH", "ZEPH": "ZEPHANIAH",
    "HAG": "HAGGAI", "HG": "HAGGAI",
    "ZEC": "ZECHARIAH", "ZECH": "ZECHARIAH",
    "MAL": "MALACHI",
    "MAT": "MATTHEW", "MATT": "MATTHEW", "MT": "MATTHEW",
    "MAR": "MARK", "MRK": "MARK", "MK": "MARK",
    "LUK": "LUKE", "LK": "LUKE",
    "JOH": "JOHN", "JOHN": "JOHN", "JHN": "JOHN", "JN": "JOHN",
    "ACT": "ACTS", "ACTS": "ACTS",
    "ROM": "ROMANS", "RO": "ROMANS", "RM": "ROMANS",
    "1CO": "1 CORINTHIANS", "1COR": "1 CORINTHIANS",
    "2CO": "2 CORINTHIANS", "2COR": "2 CORINTHIANS",
    "GAL": "GALATIANS", "GA": "GALATIANS",
    "EPH": "EPHESIANS",
    "PHP": "PHILIPPIANS", "PHIL": "PHILIPPIANS", "PHI": "PHILIPPIANS",
    "COL": "COLOSSIANS",
    "1TH": "1 THESSALONIANS", "1THES": "1 THESSALONIANS", "1THESS": "1 THESSALONIANS",
    "2TH": "2 THESSALONIANS", "2THES": "2 THESSALONIANS", "2THESS": "2 THESSALONIANS",
    "1TI": "1 TIMOTHY", "1TIM": "1 TIMOTHY",
    "2TI": "2 TIMOTHY", "2TIM": "2 TIMOTHY",
    "TIT": "TITUS", "TI": "TITUS",
    "PHM": "PHILEMON", "PHLM": "PHILEMON", "PLO": "PHILEMON",
    "HEB": "HEBREWS",
    "JAM": "JAMES", "JAS": "JAMES", "JM": "JAMES",
    "1PE": "1 PETER", "1PET": "1 PETER", "1PT": "1 PETER",
    "2PE": "2 PETER", "2PET": "2 PETER", "2PT": "2 PETER",
    "1JN": "1 JOHN", "1JHN": "1 JOHN", "1JO": "1 JOHN", "1JH": "1 JOHN",
    "2JN": "2 JOHN", "2JHN": "2 JOHN", "2JO": "2 JOHN", "2JH": "2 JOHN",
    "3JN": "3 JOHN", "3JHN": "3 JOHN", "3JO": "3 JOHN", "3JH": "3 JOHN",
    "JDE": "JUDE", "JUDE": "JUDE",
    "REV": "REVELATION", "RE": "REVELATION",
}


def _normalize_book_key(val: str) -> str:
    return re.sub(r"[^A-Z0-9]", "", (val or "").strip().upper())


def _resolve_book_by_shortname(
    short_token: str,
    books: List[Book],
    chapter_number: Optional[int] = None,
) -> Optional[Book]:
    raw_upper = (short_token or "").strip().upper()
    compact = _normalize_book_key(raw_upper)
    if not compact:
        return None

    # 1. Exact short_form match (disambiguate duplicates like PHL using chapter_number)
    exact_sf_matches = [
        b for b in books
        if _normalize_book_key(b.short_form or "") == compact
    ]
    if len(exact_sf_matches) == 1:
        return exact_sf_matches[0]
    if len(exact_sf_matches) > 1:
        if chapter_number is not None:
            fitting = [b for b in exact_sf_matches if (b.total_chapters or 0) >= chapter_number]
            if len(fitting) == 1:
                return fitting[0]
            if fitting:
                exact_sf_matches = fitting
        return exact_sf_matches[0]

    # 2. Exact name match
    for b in books:
        nm = _normalize_book_key(b.name or "")
        if nm and nm == compact:
            return b

    # 3. Canonical alias match (e.g. GEN -> GENESIS, 1SAM -> 1 SAMUEL, JDG -> JUDGES/JUDGUS)
    canonical_name = BOOK_SHORT_ALIASES.get(compact)
    if canonical_name:
        canonical_variants = {_normalize_book_key(canonical_name)}
        if canonical_name == "JUDGES":
            canonical_variants.add("JUDGUS")
        for b in books:
            nm = _normalize_book_key(b.name or "")
            if nm in canonical_variants:
                return b
        # Partial startswith against canonical name (excluding subset psalms when matching PSA)
        for b in books:
            nm_upper = (b.name or "").strip().upper()
            if compact == "PSA" and ("119" in nm_upper or "DAVID" in nm_upper or "75" in nm_upper):
                continue
            if any(_normalize_book_key(nm_upper).startswith(cv) for cv in canonical_variants):
                return b

    # 4. Unique prefix match on book name
    prefix_matches = []
    for b in books:
        nm_upper = (b.name or "").strip().upper()
        if compact in ("PSA", "PS") and ("119" in nm_upper or "DAVID" in nm_upper or "75" in nm_upper):
            continue
        if _normalize_book_key(nm_upper).startswith(compact):
            prefix_matches.append(b)
    if len(prefix_matches) == 1:
        return prefix_matches[0]

    return None


def _parse_bulk_filename(basename: str):
    """
    Parse bulk upload filename formatted as:
      BookShortForm_Chapter.<ext>
      Example: GEN_5.mp3, GEN_5.pdf, GEN_5.mp4, GEN_05.mp3, 1SA_12.mp3, GEN_5_Tamil.mp3
    Also gracefully supports:
      - numbered prefixes with underscore/space (1_SA_12.mp3, 1 SA_12.mp3)
      - space/hyphen separator when no underscore is used (GEN 5.mp3, GEN-5.mp3)
      - optional legacy _vers_ART suffix (GEN_5_32_3.mp3)
    """
    stem, ext = os.path.splitext(basename)
    ext_lower = ext.lower()
    if ext_lower in AUDIO_EXTENSIONS:
        media_type = "audio"
    elif ext_lower in VIDEO_EXTENSIONS:
        media_type = "video"
    elif ext_lower in PDF_EXTENSIONS:
        media_type = "pdf"
    else:
        return None, f"Unsupported file extension '{ext or 'none'}'"

    parts = [p.strip() for p in stem.split("_") if p.strip()]

    # Fallback if user separated BookShortForm and Chapter with a space or hyphen (e.g. "GEN 5.mp3" or "GEN-5.mp3")
    if len(parts) < 2:
        fallback_match = re.match(
            r"^\s*([1-3]?\s*[A-Za-z]+)[\s\-]+(?:CH|CHAP|CHAPTER|C)?(\d+)(?:[\s\-]+([A-Za-z][A-Za-z\s-]*))?\s*$",
            stem,
            flags=re.IGNORECASE,
        )
        if fallback_match:
            parts = [fallback_match.group(1).strip(), fallback_match.group(2).strip()]
            if fallback_match.group(3):
                parts.append(fallback_match.group(3).strip())

    if len(parts) < 2:
        return None, "Filename must follow BookShortForm_Chapter format (e.g. GEN_5.mp3)"

    # Handle numbered books separated by underscore, e.g. 1_SA_5 or 1_SAM_5
    if parts[0] in ("1", "2", "3") and len(parts) >= 3 and re.match(r"^[A-Za-z]", parts[1]):
        parts = [parts[0] + parts[1]] + parts[2:]

    book_short = parts[0]

    # Parse Chapter number (strip optional CH/C prefix)
    chap_str = re.sub(r"^(?:CH|CHAP|CHAPTER|C)", "", parts[1], flags=re.IGNORECASE).strip()
    if not chap_str.isdigit() or int(chap_str) <= 0:
        return None, f"Invalid chapter number '{parts[1]}' (expected positive integer)"
    chapter_number = int(chap_str)

    verse_count = None
    art_value = None
    file_language = None

    if len(parts) >= 3:
        third = parts[2].strip()
        vers_str = re.sub(r"^(?:V|VER|VERS|VERSES)", "", third, flags=re.IGNORECASE).strip()
        if vers_str.isdigit():
            verse_count = int(vers_str)
        elif re.match(r"^[A-Za-z][A-Za-z\s-]*$", third):
            # Format: BookShortForm_Chapter_Language (e.g. GEN_5_Tamil.mp3)
            file_language = third.title()
        elif third:
            return None, f"Invalid 3rd segment '{parts[2]}' (expected language name or leave empty for BookShortForm_Chapter)"

    if len(parts) >= 4 and not file_language:
        art_raw = re.sub(r"(?:MIN|MINS|M|HR|HRS|H)$", "", parts[3], flags=re.IGNORECASE).strip()
        art_raw = art_raw.replace("-", ".")
        try:
            art_value = float(art_raw)
        except ValueError:
            if re.match(r"^[A-Za-z][A-Za-z\s-]*$", parts[3]):
                file_language = parts[3].strip().title()
            else:
                return None, f"Invalid 4th segment '{parts[3]}'"

    if len(parts) >= 5 and not file_language:
        lang_candidate = parts[4].strip()
        if lang_candidate and re.match(r"^[A-Za-z][A-Za-z\s-]*$", lang_candidate):
            file_language = lang_candidate.title()

    return {
        "media_type": media_type,
        "ext": ext_lower,
        "book_short": book_short,
        "chapter_number": chapter_number,
        "verse_count": verse_count,
        "art": art_value,
        "language": file_language,
    }, None


def _run_pdf_extraction(file_path: str):
    """Extract PDF into structured HTML/JSON for BookIndex/SMT reader."""
    try:
        scripts_dir = os.path.join(
            os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
            "scripts",
        )
        if scripts_dir not in sys.path:
            sys.path.insert(0, scripts_dir)
        from extract_pdf import extract_pdf_to_html
        extract_pdf_to_html(file_path, UPLOAD_DIR)
    except Exception as e:
        print(f"Direct PDF extraction warning for {file_path}: {e}")
        try:
            import subprocess
            script_path = os.path.join(
                os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
                "scripts",
                "extract_pdf.py",
            )
            subprocess.run(["python", script_path, file_path, UPLOAD_DIR], check=False)
        except Exception as sub_err:
            print(f"Fallback PDF extraction failed for {file_path}: {sub_err}")


def _parse_json_media_list(raw_val: Optional[str], is_audio: bool = False, fallback_lang: str = ""):
    if not raw_val:
        return []
    try:
        parsed = json.loads(raw_val)
        if isinstance(parsed, list):
            if is_audio:
                return [
                    item if isinstance(item, dict) else {"url": str(item), "language": fallback_lang}
                    for item in parsed
                    if item
                ]
            return [str(item) for item in parsed if item]
    except Exception:
        pass
    if is_audio:
        return [{"url": raw_val, "language": fallback_lang}]
    return [raw_val]

@router.post("/sync")
async def sync_content(
    book_id: uuid.UUID = Form(...),
    chapter_id: uuid.UUID = Form(...),
    ref_link: str = Form(""),
    audio_language: str = Form(""),
    audio: Optional[UploadFile] = File(None),
    audios: List[UploadFile] = File(default=[]),
    audio_languages: str = Form("[]"),
    existing_audios: str = Form(None),
    existing_videos: str = Form(None),
    existing_pdfs: str = Form(None),
    videos: List[UploadFile] = File(default=[]),
    pdfs: List[UploadFile] = File(default=[]),
    db: AsyncSession = Depends(get_db)
):
    try:
        audio_url = None
        video_url = None
        
        # Check if an existing row exists to preserve its media if an empty file is sent
        result = await db.execute(select(Content).filter(
            Content.book_id == book_id,
            Content.chapter_id == chapter_id
        ))
        existing = result.scalars().first()

        existing_audios_list = []
        if existing_audios is not None:
            try:
                existing_audios_list = json.loads(existing_audios)
            except Exception:
                existing_audios_list = []
        else:
            if existing and existing.audio_url:
                try:
                    parsed = json.loads(existing.audio_url)
                    if isinstance(parsed, list):
                        existing_audios_list = parsed
                    else:
                        existing_audios_list = [{"url": existing.audio_url, "language": existing.audio_language or ""}]
                except Exception:
                    existing_audios_list = [{"url": existing.audio_url, "language": existing.audio_language or ""}]

        try:
            new_languages = json.loads(audio_languages) if audio_languages else []
        except Exception:
            new_languages = []

        if audio and audio.filename:
            ext = os.path.splitext(audio.filename)[1]
            filename = f"audio_{book_id.hex}_{chapter_id.hex}_{uuid.uuid4().hex}{ext}"
            file_path = os.path.join(UPLOAD_DIR, filename)
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(audio.file, buffer)
            existing_audios_list.append({"url": f"/api/uploads/{filename}", "language": audio_language or ""})
            
        for i, a_file in enumerate(audios):
            if a_file and a_file.filename:
                ext = os.path.splitext(a_file.filename)[1]
                filename = f"audio_{book_id.hex}_{chapter_id.hex}_{uuid.uuid4().hex}{ext}"
                file_path = os.path.join(UPLOAD_DIR, filename)
                with open(file_path, "wb") as buffer:
                    shutil.copyfileobj(a_file.file, buffer)
                lang = new_languages[i] if i < len(new_languages) else ""
                existing_audios_list.append({"url": f"/api/uploads/{filename}", "language": lang})

        audio_url_json = json.dumps(existing_audios_list) if existing_audios_list else None
        
        # for backwards compatibility
        first_lang = existing_audios_list[0]["language"] if existing_audios_list and "language" in existing_audios_list[0] else audio_language
        first_url = existing_audios_list[0]["url"] if existing_audios_list and "url" in existing_audios_list[0] else None
            
        video_urls = []
        if existing_videos is not None:
            try:
                video_urls = json.loads(existing_videos)
            except Exception:
                video_urls = []
        else:
            if existing and existing.video_url:
                try:
                    parsed = json.loads(existing.video_url)
                    if isinstance(parsed, list):
                        video_urls = parsed
                    else:
                        if existing.video_url:
                            video_urls = [existing.video_url]
                except Exception:
                    if existing.video_url:
                         video_urls = [existing.video_url]

        for video in videos:
            if video and video.filename:
                ext = os.path.splitext(video.filename)[1]
                filename = f"video_{book_id.hex}_{chapter_id.hex}_{uuid.uuid4().hex}{ext}"
                file_path = os.path.join(UPLOAD_DIR, filename)
                with open(file_path, "wb") as buffer:
                    shutil.copyfileobj(video.file, buffer)
                video_urls.append(f"/api/uploads/{filename}")
                
        video_url_json = json.dumps(video_urls) if video_urls else None
        
        pdf_urls = []
        if existing_pdfs is not None:
            try:
                pdf_urls = json.loads(existing_pdfs)
            except Exception:
                pdf_urls = []
        else:
            if existing and existing.pdf_url:
                try:
                    parsed = json.loads(existing.pdf_url)
                    if isinstance(parsed, list):
                        pdf_urls = parsed
                    else:
                        if existing.pdf_url:
                            pdf_urls = [existing.pdf_url]
                except Exception:
                    if existing.pdf_url:
                         pdf_urls = [existing.pdf_url]

        for pdf in pdfs:
            if pdf and pdf.filename:
                ext = os.path.splitext(pdf.filename)[1]
                filename = f"pdf_{book_id.hex}_{chapter_id.hex}_{uuid.uuid4().hex}{ext}"
                file_path = os.path.join(UPLOAD_DIR, filename)
                with open(file_path, "wb") as buffer:
                    shutil.copyfileobj(pdf.file, buffer)
                pdf_urls.append(f"/api/uploads/{filename}")
                
                if ext.lower() == ".pdf":
                    import subprocess
                    script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts", "extract_pdf.py")
                    subprocess.run(["python", script_path, file_path, UPLOAD_DIR], check=False)
                
        pdf_url_json = json.dumps(pdf_urls) if pdf_urls else None

        upsert_stmt = insert(Content).values(
            id=uuid.uuid4(),
            book_id=book_id,
            chapter_id=chapter_id,
            audio_url=audio_url_json,
            audio_language=first_lang,
            video_url=video_url_json,
            pdf_url=pdf_url_json,
            ref_link=ref_link
        )
        
        on_conflict_stmt = upsert_stmt.on_conflict_do_update(
            index_elements=['book_id', 'chapter_id'],
            set_={
                'audio_url': upsert_stmt.excluded.audio_url,
                'audio_language': upsert_stmt.excluded.audio_language,
                'video_url': upsert_stmt.excluded.video_url,
                'pdf_url': upsert_stmt.excluded.pdf_url,
                'ref_link': upsert_stmt.excluded.ref_link
            }
        )
        
        await db.execute(on_conflict_stmt)
        await db.commit()
        
        return {
            "status": "success", 
            "audio_url": audio_url_json,
            "audio_language": first_lang,
            "video_url": video_url_json,
            "pdf_url": pdf_url_json,
            "ref_link": ref_link
        }
        
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/list")
async def list_contents(db: AsyncSession = Depends(get_db)):
    # Join with Book and Chapter to get names + chapter verse_count & art
    query = (
        select(Content, Book.name, Book.short_form, Chapter.chapter_number, Chapter.verse_count, Chapter.art)
        .join(Book, Content.book_id == Book.id)
        .join(Chapter, Content.chapter_id == Chapter.id)
        .order_by(Book.name, Chapter.chapter_number)
    )
    result = await db.execute(query)
    rows = result.fetchall()
    
    contents = []
    for content, book_name, book_short_form, chapter_number, verse_count, art in rows:
        contents.append({
            "id": str(content.id),
            "book_id": str(content.book_id),
            "chapter_id": str(content.chapter_id),
            "book_name": book_name,
            "book_short_form": (book_short_form or "").strip(),
            "chapter_number": chapter_number,
            "verse_count": verse_count,
            "art": art,
            "audio_url": content.audio_url,
            "audio_language": content.audio_language,
            "video_url": content.video_url,
            "pdf_url": content.pdf_url,
            "ref_link": content.ref_link,
            "created_at": content.created_at
        })
    return contents


@router.post("/bulk-zip")
async def bulk_upload_zip(
    zip_file: UploadFile = File(...),
    audio_language: str = Form("English"),
    upload_mode: str = Form("merge"),  # 'merge' | 'replace'
    db: AsyncSession = Depends(get_db),
):
    """
    Bulk upload Audios, Videos, and PDFs packaged inside a single .zip archive.
    Expected filename convention inside ZIP:
        Bookshortname_Chap_vers_ART.<ext>
        Example: GEN_5_32_3.mp3, GEN_5_32_3.pdf, GEN_5_32_3.mp4
    """
    if not zip_file or not zip_file.filename:
        raise HTTPException(status_code=400, detail="Please upload a .zip file.")
    if not zip_file.filename.lower().endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only .zip files are supported for bulk media upload.")

    replace_mode = (upload_mode or "merge").strip().lower() == "replace"
    default_lang = (audio_language or "").strip()

    tmp_zip_path = None
    try:
        # Stream ZIP upload to a temporary file on disk to support large video/audio archives
        with tempfile.NamedTemporaryFile(delete=False, suffix=".zip") as tmp_f:
            tmp_zip_path = tmp_f.name
            while True:
                chunk = await zip_file.read(1024 * 1024)
                if not chunk:
                    break
                tmp_f.write(chunk)

        if not zipfile.is_zipfile(tmp_zip_path):
            raise HTTPException(status_code=400, detail="The uploaded file is not a valid ZIP archive.")

        # Preload all books & chapters once
        books_res = await db.execute(select(Book).options(selectinload(Book.chapters)))
        all_books = list(books_res.scalars().all())
        if not all_books:
            raise HTTPException(status_code=400, detail="No books found in Book Master. Please add books first.")

        # Map (book_id, chapter_number) -> Chapter
        chapter_map = {}
        for b in all_books:
            for ch in (b.chapters or []):
                chapter_map[(b.id, int(ch.chapter_number))] = ch

        # Preload existing contents keyed by (book_id, chapter_id)
        existing_contents_res = await db.execute(select(Content))
        content_map = {
            (c.book_id, c.chapter_id): c
            for c in existing_contents_res.scalars().all()
        }

        processed_items = []
        skipped_items = []
        touched_book_ids = set()
        # Group new media per (book.id, chapter.id) so multiple files for the same chapter merge cleanly
        staged_media = {}  # (book_id, chapter_id) -> {"audios": [], "videos": [], "pdfs": []}
        chapters_created = 0
        chapters_updated = 0
        audio_count = 0
        video_count = 0
        pdf_count = 0

        with zipfile.ZipFile(tmp_zip_path, "r") as zf:
            entries = sorted(zf.infolist(), key=lambda info: info.filename)
            for info in entries:
                if info.is_dir():
                    continue

                raw_path = info.filename.replace("\\", "/")
                basename = os.path.basename(raw_path).strip()
                # Ignore macOS / Windows archive metadata junk
                if (
                    not basename
                    or basename.startswith(".")
                    or basename.startswith("._")
                    or "/__MACOSX/" in f"/{raw_path}"
                    or basename.lower() in ("thumbs.db", "desktop.ini")
                ):
                    continue

                parsed_meta, parse_err = _parse_bulk_filename(basename)
                if parse_err:
                    skipped_items.append({
                        "file": basename,
                        "reason": parse_err,
                    })
                    continue

                matched_book = _resolve_book_by_shortname(
                    parsed_meta["book_short"],
                    all_books,
                    chapter_number=parsed_meta["chapter_number"],
                )
                if not matched_book:
                    skipped_items.append({
                        "file": basename,
                        "reason": f"Book short name '{parsed_meta['book_short']}' not found in Book Master",
                    })
                    continue

                chap_num = parsed_meta["chapter_number"]
                chap_key = (matched_book.id, chap_num)
                chapter_obj = chapter_map.get(chap_key)

                if chapter_obj is None:
                    chapter_obj = Chapter(
                        id=uuid.uuid4(),
                        book_id=matched_book.id,
                        chapter_number=chap_num,
                        verse_count=parsed_meta["verse_count"] or 0,
                        art=parsed_meta["art"] if parsed_meta["art"] is not None else 0.0,
                        english_words=0,
                        hebrew_words=0,
                        greek_words=0,
                    )
                    db.add(chapter_obj)
                    await db.flush()
                    chapter_map[chap_key] = chapter_obj
                    chapters_created += 1
                    touched_book_ids.add(matched_book.id)
                else:
                    chap_dirty = False
                    if parsed_meta["verse_count"] is not None and chapter_obj.verse_count != parsed_meta["verse_count"]:
                        chapter_obj.verse_count = parsed_meta["verse_count"]
                        chap_dirty = True
                    if parsed_meta["art"] is not None and chapter_obj.art != parsed_meta["art"]:
                        chapter_obj.art = parsed_meta["art"]
                        chap_dirty = True
                    if chap_dirty:
                        chapters_updated += 1
                        touched_book_ids.add(matched_book.id)

                media_type = parsed_meta["media_type"]
                ext = parsed_meta["ext"]
                saved_filename = f"{media_type}_{matched_book.id.hex}_{chapter_obj.id.hex}_{uuid.uuid4().hex}{ext}"
                dest_path = os.path.join(UPLOAD_DIR, saved_filename)

                with zf.open(info, "r") as src_stream, open(dest_path, "wb") as dst_stream:
                    shutil.copyfileobj(src_stream, dst_stream)

                media_url = f"/api/uploads/{saved_filename}"

                if media_type == "pdf":
                    _run_pdf_extraction(dest_path)

                bc_key = (matched_book.id, chapter_obj.id)
                if bc_key not in staged_media:
                    staged_media[bc_key] = {"audios": [], "videos": [], "pdfs": []}

                resolved_lang = parsed_meta["language"] or default_lang
                if media_type == "audio":
                    staged_media[bc_key]["audios"].append({"url": media_url, "language": resolved_lang})
                    audio_count += 1
                elif media_type == "video":
                    staged_media[bc_key]["videos"].append(media_url)
                    video_count += 1
                elif media_type == "pdf":
                    staged_media[bc_key]["pdfs"].append(media_url)
                    pdf_count += 1

                processed_items.append({
                    "file": basename,
                    "book_name": matched_book.name,
                    "book_short": parsed_meta["book_short"].upper(),
                    "chapter_number": chap_num,
                    "verse_count": chapter_obj.verse_count,
                    "art": chapter_obj.art,
                    "media_type": media_type,
                    "language": resolved_lang if media_type == "audio" else None,
                    "url": media_url,
                })

        # Upsert Content rows for every touched (book_id, chapter_id)
        for (b_id, c_id), new_media in staged_media.items():
            existing = content_map.get((b_id, c_id))

            existing_audios = _parse_json_media_list(
                existing.audio_url if existing else None,
                is_audio=True,
                fallback_lang=(existing.audio_language or "") if existing else "",
            )
            existing_videos = _parse_json_media_list(existing.video_url if existing else None, is_audio=False)
            existing_pdfs = _parse_json_media_list(existing.pdf_url if existing else None, is_audio=False)
            existing_ref = existing.ref_link if existing else ""

            if new_media["audios"]:
                final_audios = new_media["audios"] if replace_mode else (existing_audios + new_media["audios"])
            else:
                final_audios = existing_audios

            if new_media["videos"]:
                final_videos = new_media["videos"] if replace_mode else (existing_videos + new_media["videos"])
            else:
                final_videos = existing_videos

            if new_media["pdfs"]:
                final_pdfs = new_media["pdfs"] if replace_mode else (existing_pdfs + new_media["pdfs"])
            else:
                final_pdfs = existing_pdfs

            audio_json = json.dumps(final_audios) if final_audios else None
            first_lang = (
                final_audios[0].get("language", "")
                if final_audios and isinstance(final_audios[0], dict)
                else (existing.audio_language if existing else "")
            )
            video_json = json.dumps(final_videos) if final_videos else None
            pdf_json = json.dumps(final_pdfs) if final_pdfs else None

            upsert_stmt = insert(Content).values(
                id=uuid.uuid4(),
                book_id=b_id,
                chapter_id=c_id,
                audio_url=audio_json,
                audio_language=first_lang,
                video_url=video_json,
                pdf_url=pdf_json,
                ref_link=existing_ref or "",
            )
            on_conflict_stmt = upsert_stmt.on_conflict_do_update(
                index_elements=["book_id", "chapter_id"],
                set_={
                    "audio_url": upsert_stmt.excluded.audio_url,
                    "audio_language": upsert_stmt.excluded.audio_language,
                    "video_url": upsert_stmt.excluded.video_url,
                    "pdf_url": upsert_stmt.excluded.pdf_url,
                    "ref_link": upsert_stmt.excluded.ref_link,
                },
            )
            await db.execute(on_conflict_stmt)

        # Recalculate aggregate chapter totals on any books whose chapters were created/updated
        for b_id in touched_book_ids:
            book_obj = next((b for b in all_books if b.id == b_id), None)
            if not book_obj:
                continue
            b_chaps = [ch for (bk, _), ch in chapter_map.items() if bk == b_id]
            book_obj.total_chapters = len(b_chaps)
            total_v = sum(int(ch.verse_count or 0) for ch in b_chaps)
            total_a = round(sum(float(ch.art or 0.0) for ch in b_chaps), 2)
            if total_v > 0:
                book_obj.total_verses = total_v
            if total_a > 0:
                book_obj.total_art = total_a

        await db.commit()

        return {
            "status": "success",
            "processed_files": len(processed_items),
            "skipped_files": len(skipped_items),
            "chapters_affected": len(staged_media),
            "chapters_created": chapters_created,
            "chapters_updated": chapters_updated,
            "counts": {
                "audio": audio_count,
                "video": video_count,
                "pdf": pdf_count,
            },
            "items": processed_items,
            "skipped": skipped_items,
        }
    except HTTPException:
        await db.rollback()
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Bulk ZIP upload failed: {str(e)}")
    finally:
        if tmp_zip_path and os.path.exists(tmp_zip_path):
            try:
                os.remove(tmp_zip_path)
            except Exception:
                pass

@router.post("/bulk")
async def bulk_sync_content(payload: BulkContentRequest, db: AsyncSession = Depends(get_db)):
    try:
        inserted_count = 0
        for item in payload.items:
            # Resolve book and chapter IDs
            book_res = await db.execute(select(Book).filter(Book.name == item.book_name))
            book = book_res.scalars().first()
            if not book:
                continue # Skip if book not found
                
            chap_res = await db.execute(select(Chapter).filter(
                Chapter.book_id == book.id, 
                Chapter.chapter_number == item.chapter_number
            ))
            chapter = chap_res.scalars().first()
            if not chapter:
                continue # Skip if chapter not found

            # Prepare upsert statement
            upsert_stmt = insert(Content).values(
                id=uuid.uuid4(),
                book_id=book.id,
                chapter_id=chapter.id,
                audio_url=item.audio_url,
                audio_language=getattr(item, 'audio_language', None),
                video_url=item.video_url,
                pdf_url=getattr(item, 'pdf_url', None),
                ref_link=item.ref_link
            )
            
            on_conflict_stmt = upsert_stmt.on_conflict_do_update(
                index_elements=['book_id', 'chapter_id'],
                set_={
                    'audio_url': upsert_stmt.excluded.audio_url,
                    'audio_language': upsert_stmt.excluded.audio_language,
                    'video_url': upsert_stmt.excluded.video_url,
                    'pdf_url': upsert_stmt.excluded.pdf_url,
                    'ref_link': upsert_stmt.excluded.ref_link
                }
            )
            
            await db.execute(on_conflict_stmt)
            inserted_count += 1
            
        await db.commit()
        return {"status": "success", "processed": inserted_count, "total_requested": len(payload.items)}
        
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/upload")
async def upload_files(file: List[UploadFile] = File(...)):
    try:
        urls = []
        for f in file:
            if f and f.filename:
                ext = os.path.splitext(f.filename)[1]
                filename = f"media_{uuid.uuid4().hex}{ext}"
                file_path = os.path.join(UPLOAD_DIR, filename)
                with open(file_path, "wb") as buffer:
                    shutil.copyfileobj(f.file, buffer)
                urls.append(f"/api/uploads/{filename}")
                
                if ext.lower() == ".pdf":
                    import subprocess
                    script_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "scripts", "extract_pdf.py")
                    subprocess.run(["python", script_path, file_path, UPLOAD_DIR], check=False)
        return {"status": "success", "urls": urls}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{id}")
async def delete_content(id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(delete(Content).where(Content.id == id))
    if result.rowcount == 0:
        await db.rollback()
        raise HTTPException(status_code=404, detail="Content not found")
        
    await db.commit()
    return {"status": "success", "message": "Content deleted successfully"}
