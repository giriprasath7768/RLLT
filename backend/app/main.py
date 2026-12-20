from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from app.db.database import engine
from app.db.models import Base # Ensure all models are loaded

@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        # Programmatically ensure theme_config JSON column exists in Postgres or SQLite
        try:
            from sqlalchemy import text
            await conn.execute(text("ALTER TABLE users ADD COLUMN IF NOT EXISTS theme_config JSON;"))
        except Exception as e:
            try:
                from sqlalchemy import text
                await conn.execute(text("ALTER TABLE users ADD COLUMN theme_config JSON;"))
            except Exception as e2:
                # Column likely already exists
                pass
        try:
            from sqlalchemy import text
            await conn.execute(text("ALTER TABLE books ADD COLUMN IF NOT EXISTS category VARCHAR;"))
        except Exception:
            pass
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
                try:
                    from sqlalchemy import text
                    await conn.execute(text(f"ALTER TABLE {tbl} ADD COLUMN IF NOT EXISTS {col_def};"))
                except Exception:
                    pass
    yield

app = FastAPI(title="Media Platform API", lifespan=lifespan)

from starlette.middleware.base import BaseHTTPMiddleware
from app.api.websockets import manager
import json

class BroadcastUpdateMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response = await call_next(request)
        if request.method in ["POST", "PUT", "DELETE", "PATCH"]:
            if response.status_code >= 200 and response.status_code < 300:
                # Do not broadcast auth events to prevent too much noise
                if not request.url.path.startswith("/api/auth"):
                    try:
                        await manager.broadcast(json.dumps({
                            "type": "data_updated",
                            "method": request.method,
                            "path": request.url.path
                        }))
                    except Exception as e:
                        pass
        return response

app.add_middleware(BroadcastUpdateMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost", "http://127.0.0.1", "http://localhost:80", "http://127.0.0.1:80"],
    allow_origin_regex="https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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

import os
from fastapi.staticfiles import StaticFiles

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

from sqlalchemy import text
from app.db.database import get_db
from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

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
