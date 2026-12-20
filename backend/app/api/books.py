from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy.orm import selectinload
from typing import List
from uuid import UUID
import uuid

from app.db.database import get_db
from app.db.models import Book, Chapter, Content, SevenTNTContent, StudentHighlight
from app.schemas.book import BookCreate, BookUpdate, BookResponse

router = APIRouter()

@router.get("", response_model=List[BookResponse])
async def get_books(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Book).options(selectinload(Book.chapters)).order_by(Book.name))
    books = result.scalars().all()
    return books

@router.get("/", response_model=List[BookResponse], include_in_schema=False)
async def get_books_slash(db: AsyncSession = Depends(get_db)):
    return await get_books(db)

@router.post("", response_model=BookResponse, status_code=status.HTTP_201_CREATED)
async def create_book(book_in: BookCreate, db: AsyncSession = Depends(get_db)):
    db_book = Book(id=uuid.uuid4(), **book_in.model_dump())
    db.add(db_book)
    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail=str(e))
        
    result = await db.execute(select(Book).options(selectinload(Book.chapters)).filter(Book.id == db_book.id))
    return result.scalars().first()

@router.post("/", response_model=BookResponse, status_code=status.HTTP_201_CREATED, include_in_schema=False)
async def create_book_slash(book_in: BookCreate, db: AsyncSession = Depends(get_db)):
    return await create_book(book_in, db)


@router.post("/bulk", status_code=status.HTTP_201_CREATED)
async def bulk_create_books(books_in: List[BookCreate], db: AsyncSession = Depends(get_db)):
    try:
        existing_res = await db.execute(select(Book))
        existing_books = existing_res.scalars().all()
        by_name = {
            (b.name or "").strip().lower(): b
            for b in existing_books
            if (b.name or "").strip()
        }

        created_count = 0
        updated_count = 0

        for b_in in books_in:
            clean_name = (b_in.name or "").strip()
            if not clean_name:
                continue

            key = clean_name.lower()
            existing = by_name.get(key)
            data = b_in.model_dump()
            data["name"] = clean_name

            if existing:
                if data.get("short_form") is not None and str(data["short_form"]).strip() != "":
                    existing.short_form = str(data["short_form"]).strip()
                if data.get("category") is not None and str(data["category"]).strip() != "":
                    existing.category = str(data["category"]).strip()
                if data.get("author") is not None and str(data["author"]).strip() not in ("", "Unknown"):
                    existing.author = str(data["author"]).strip()
                elif not existing.author and data.get("author"):
                    existing.author = str(data["author"]).strip()
                if data.get("book_type") is not None and str(data["book_type"]).strip() != "":
                    existing.book_type = str(data["book_type"]).strip()
                if data.get("total_chapters") is not None and data["total_chapters"] > 0:
                    existing.total_chapters = data["total_chapters"]
                if data.get("total_verses") is not None and data["total_verses"] > 0:
                    existing.total_verses = data["total_verses"]
                if data.get("total_art") is not None and data["total_art"] > 0:
                    existing.total_art = data["total_art"]
                if data.get("ppl") is not None and data["ppl"] > 0:
                    existing.ppl = data["ppl"]
                updated_count += 1
            else:
                if data.get("short_form") is not None:
                    data["short_form"] = str(data["short_form"]).strip()
                if data.get("category") is not None:
                    data["category"] = str(data["category"]).strip()
                if not data.get("author") or not str(data["author"]).strip():
                    data["author"] = "Unknown"
                if data.get("book_type") is not None:
                    data["book_type"] = str(data["book_type"]).strip()
                new_book = Book(id=uuid.uuid4(), **data)
                db.add(new_book)
                by_name[key] = new_book
                created_count += 1

        await db.commit()
        total = created_count + updated_count
        return {
            "message": f"Successfully processed {total} books ({created_count} created, {updated_count} updated).",
            "created": created_count,
            "updated": updated_count,
        }
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=400, detail=f"Bulk import failed: {str(e)}")

@router.put("/{book_id}", response_model=BookResponse)
async def update_book(book_id: UUID, book_in: BookUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Book).options(selectinload(Book.chapters)).filter(Book.id == book_id))
    db_book = result.scalars().first()
    if not db_book:
        raise HTTPException(status_code=404, detail="Book not found")
        
    update_data = book_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_book, key, value)
        
    await db.commit()
    
    result = await db.execute(select(Book).options(selectinload(Book.chapters)).filter(Book.id == book_id))
    return result.scalars().first()

async def _delete_books_with_dependents(book_ids: List[UUID], db: AsyncSession) -> int:
    if not book_ids:
        return 0

    chap_res = await db.execute(select(Chapter.id).where(Chapter.book_id.in_(book_ids)))
    chapter_ids = list(chap_res.scalars().all())

    # 1. Remove highlights referencing these books or chapters
    if chapter_ids:
        await db.execute(
            delete(StudentHighlight).where(
                (StudentHighlight.book_id.in_(book_ids)) | (StudentHighlight.chapter_id.in_(chapter_ids))
            )
        )
    else:
        await db.execute(delete(StudentHighlight).where(StudentHighlight.book_id.in_(book_ids)))

    # 2. Remove training contents referencing these books or chapters
    if chapter_ids:
        await db.execute(
            delete(Content).where(
                (Content.book_id.in_(book_ids)) | (Content.chapter_id.in_(chapter_ids))
            )
        )
    else:
        await db.execute(delete(Content).where(Content.book_id.in_(book_ids)))

    # 3. Remove 7-TNT contents referencing these books
    await db.execute(delete(SevenTNTContent).where(SevenTNTContent.book_id.in_(book_ids)))

    # 4. Remove chapters referencing these books
    await db.execute(delete(Chapter).where(Chapter.book_id.in_(book_ids)))

    # 5. Remove the books themselves
    del_res = await db.execute(delete(Book).where(Book.id.in_(book_ids)))
    return del_res.rowcount or 0


@router.post("/bulk-delete", response_model=dict)
async def bulk_delete_books(book_ids: List[UUID], db: AsyncSession = Depends(get_db)):
    if not book_ids:
        raise HTTPException(status_code=400, detail="No book IDs provided")
    try:
        deleted_count = await _delete_books_with_dependents(book_ids, db)
        await db.commit()
        return {"message": f"Successfully deleted {deleted_count} book(s).", "deleted": deleted_count}
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete books: {str(e)}")


@router.delete("/{book_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_book(book_id: UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Book.id).where(Book.id == book_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Book not found")

    try:
        await _delete_books_with_dependents([book_id], db)
        await db.commit()
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete book: {str(e)}")
    return None
