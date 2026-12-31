from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import declarative_base
from app.core.config import settings

# Create async SQLAlchemy engine
# Disable asyncpg prepared statement cache (statement_cache_size=0) so startup/runtime
# DDL migrations (ALTER TABLE / CREATE TABLE) never trigger InvalidCachedStatementError.
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=True,  # Set to False in production
    pool_pre_ping=True,
    connect_args={"statement_cache_size": 0},
)

# Async session maker
AsyncSessionLocal = async_sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)

Base = declarative_base()

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session
