import secrets
from typing import List
from uuid import UUID
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.db.database import get_db
from app.db.models import SHEMAUser, SHEMAAssignment, User, UserRole, Location
from app.schemas.shema_user import SHEMAUserCreate, SHEMAUserUpdate, SHEMAUserResponse
from app.schemas.assignment import AssignmentBulkCreate, AssignmentBulkRemove
from app.api.auth import get_current_user
from app.core.security import get_password_hash
from app.services.email_service import send_shema_registration_email

router = APIRouter()


async def verify_admin_or_super(current_user: User = Depends(get_current_user)):
    if getattr(current_user, "role", "") not in [UserRole.super_admin, UserRole.admin]:
        raise HTTPException(
            status_code=403,
            detail="Not enough permissions. Super Admin or Admin required.",
        )
    return current_user


@router.get("/me/chart", response_model=dict)
async def get_my_shema_chart(
    db: AsyncSession = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if getattr(current_user, "role", "") != "shema_user":
        raise HTTPException(status_code=403, detail="Not a SHEMA User")

    assign_res = await db.execute(
        select(SHEMAAssignment)
        .where(SHEMAAssignment.user_id == current_user.id)
        .order_by(SHEMAAssignment.created_at.desc())
    )
    assignment = assign_res.scalars().first()

    empty_resp = {
        "assigned": False,
        "id": None,
        "state_payload": None,
        "payload": "[]",
        "filter": "main",
        "module": 5,
        "facet": 2,
        "phase": 1,
        "banner_text": None,
        "chart_type": None,
        "date": None,
        "time": None,
        "start_date": None,
        "end_date": None,
    }

    if not assignment or not assignment.chart_id:
        return empty_resp

    from app.db.models import (
        ChartMapping,
        OilChartMapping,
        SevenTNTChartMapping,
        SevenTNTDayCycleChartMapping,
    )
    from app.api.charts import ReadingPlanChartMapping, ensure_chart_columns_ready

    try:
        cid = UUID(str(assignment.chart_id))
    except Exception:
        return empty_resp

    await ensure_chart_columns_ready(db)

    chart_obj = None
    for model_cls in (
        ReadingPlanChartMapping,
        ChartMapping,
        OilChartMapping,
        SevenTNTChartMapping,
        SevenTNTDayCycleChartMapping,
    ):
        try:
            res = await db.execute(select(model_cls).where(model_cls.id == cid))
            found = res.scalars().first()
            if found:
                chart_obj = found
                break
        except Exception:
            continue

    if not chart_obj:
        return empty_resp

    filter_type = "morning_evening" if "Morning/Evening" in (assignment.chart_type or "") else "main"
    assigned_start_str = assignment.start_date.strftime("%Y-%m-%d") if assignment.start_date else None
    chart_date = assigned_start_str or getattr(chart_obj, "date", None)

    return {
        "assigned": True,
        "id": str(chart_obj.id),
        "module": getattr(chart_obj, "module", 5),
        "facet": getattr(chart_obj, "facet", 2),
        "phase": getattr(chart_obj, "phase", 1),
        "banner_text": getattr(chart_obj, "banner_text", None),
        "t_label": getattr(chart_obj, "t_label", None),
        "date": chart_date,
        "time": getattr(chart_obj, "time", None),
        "created_at": chart_obj.created_at.isoformat() if getattr(chart_obj, "created_at", None) else None,
        "state_payload": chart_obj.state_payload,
        "payload": chart_obj.state_payload,
        "chart_type": assignment.chart_type,
        "start_date": assignment.start_date.isoformat() if assignment.start_date else None,
        "end_date": assignment.end_date.isoformat() if assignment.end_date else None,
        "filter": filter_type,
    }


@router.get("", response_model=List[SHEMAUserResponse])
async def get_shema_users(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(verify_admin_or_super),
):
    query = (
        select(SHEMAUser, Location)
        .join(Location, SHEMAUser.location_id == Location.id)
        .order_by(SHEMAUser.created_at.desc())
    )

    if current_user.role == UserRole.admin:
        from app.db.models import Admin
        admin_res = await db.execute(select(Admin).where(Admin.user_id == current_user.id))
        admin = admin_res.scalars().first()
        if admin:
            query = query.where(SHEMAUser.location_id == admin.location_id)
        else:
            return []

    result = await db.execute(query)
    users_with_locs = result.all()

    assignments_res = await db.execute(
        select(SHEMAAssignment).order_by(SHEMAAssignment.created_at.desc())
    )
    assignments = assignments_res.scalars().all()

    user_assignments = {}
    for a in assignments:
        if a.user_id not in user_assignments:
            user_assignments[a.user_id] = a

    users_list = []
    for user, location in users_with_locs:
        assignment = user_assignments.get(user.id)
        users_list.append(
            SHEMAUserResponse(
                id=user.id,
                name=user.name,
                mobile_number=user.mobile_number,
                email=user.email,
                address=user.address,
                location_id=user.location_id,
                is_active=user.is_active,
                created_at=user.created_at,
                city=location.city,
                country=location.country,
                continent=location.continent,
                plain_password=user.plain_password,
                assigned_chart_id=assignment.chart_id if assignment else None,
                assigned_chart_type=assignment.chart_type if assignment else None,
            )
        )
    return users_list


@router.post("", response_model=SHEMAUserResponse, status_code=status.HTTP_201_CREATED)
async def create_shema_user(
    user: SHEMAUserCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(verify_admin_or_super),
):
    clean_email = user.email.strip().lower()
    clean_mobile = user.mobile_number.strip()

    # Check if email exists
    email_res = await db.execute(select(SHEMAUser).where(SHEMAUser.email == clean_email))
    if email_res.scalars().first():
        raise HTTPException(status_code=400, detail="Email ID already registered")

    # Check if mobile exists
    mob_res = await db.execute(select(SHEMAUser).where(SHEMAUser.mobile_number == clean_mobile))
    if mob_res.scalars().first():
        raise HTTPException(status_code=400, detail="Mobile number already registered")

    # Verify location exists
    loc_result = await db.execute(select(Location).where(Location.id == user.location_id))
    location = loc_result.scalars().first()
    if not location:
        raise HTTPException(status_code=400, detail="Invalid location ID")

    if current_user.role == UserRole.admin:
        from app.db.models import Admin
        admin_res = await db.execute(select(Admin).where(Admin.user_id == current_user.id))
        admin = admin_res.scalars().first()
        if not admin or admin.location_id != user.location_id:
            raise HTTPException(status_code=403, detail="Cannot create user for a different location")

    # Generate password and hash it
    raw_password = secrets.token_hex(4)  # 8-char alphanumeric password
    hashed_password = get_password_hash(raw_password)

    new_user = SHEMAUser(
        name=user.name.strip(),
        mobile_number=clean_mobile,
        email=clean_email,
        address=user.address.strip() if user.address else None,
        location_id=user.location_id,
        is_active=user.is_active,
        password_hash=hashed_password,
        plain_password=raw_password,
    )
    db.add(new_user)
    try:
        await db.commit()
        await db.refresh(new_user)
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

    # Send generated password to the registered email ID
    background_tasks.add_task(
        send_shema_registration_email,
        clean_email,
        new_user.name,
        clean_mobile,
        raw_password,
    )

    return SHEMAUserResponse(
        id=new_user.id,
        name=new_user.name,
        mobile_number=new_user.mobile_number,
        email=new_user.email,
        address=new_user.address,
        location_id=new_user.location_id,
        is_active=new_user.is_active,
        created_at=new_user.created_at,
        city=location.city,
        country=location.country,
        continent=location.continent,
        plain_password=new_user.plain_password,
        assigned_chart_id=None,
        assigned_chart_type=None,
    )


@router.put("/{user_id}", response_model=SHEMAUserResponse)
async def update_shema_user(
    user_id: UUID,
    payload: SHEMAUserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(verify_admin_or_super),
):
    result = await db.execute(select(SHEMAUser).where(SHEMAUser.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="SHEMA User not found")

    if current_user.role == UserRole.admin:
        from app.db.models import Admin
        admin_res = await db.execute(select(Admin).where(Admin.user_id == current_user.id))
        admin = admin_res.scalars().first()
        if not admin or admin.location_id != user.location_id:
            raise HTTPException(status_code=403, detail="Cannot update user from a different location")

    update_data = payload.model_dump(exclude_unset=True)

    if "email" in update_data and update_data["email"]:
        clean_email = update_data["email"].strip().lower()
        update_data["email"] = clean_email
        if clean_email != user.email:
            email_res = await db.execute(select(SHEMAUser).where(SHEMAUser.email == clean_email))
            if email_res.scalars().first():
                raise HTTPException(status_code=400, detail="Email ID already registered")

    if "mobile_number" in update_data and update_data["mobile_number"]:
        clean_mobile = update_data["mobile_number"].strip()
        update_data["mobile_number"] = clean_mobile
        if clean_mobile != user.mobile_number:
            mob_res = await db.execute(select(SHEMAUser).where(SHEMAUser.mobile_number == clean_mobile))
            if mob_res.scalars().first():
                raise HTTPException(status_code=400, detail="Mobile number already registered")

    for field, value in update_data.items():
        setattr(user, field, value)

    try:
        await db.commit()
        await db.refresh(user)
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

    loc_res = await db.execute(select(Location).where(Location.id == user.location_id))
    location = loc_res.scalar_one_or_none()

    assign_res = await db.execute(
        select(SHEMAAssignment)
        .where(SHEMAAssignment.user_id == user.id)
        .order_by(SHEMAAssignment.created_at.desc())
    )
    assignment = assign_res.scalars().first()

    return SHEMAUserResponse(
        id=user.id,
        name=user.name,
        mobile_number=user.mobile_number,
        email=user.email,
        address=user.address,
        location_id=user.location_id,
        is_active=user.is_active,
        created_at=user.created_at,
        city=location.city if location else "",
        country=location.country if location else "",
        continent=location.continent if location else "",
        plain_password=user.plain_password,
        assigned_chart_id=assignment.chart_id if assignment else None,
        assigned_chart_type=assignment.chart_type if assignment else None,
    )


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_shema_user(
    user_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(verify_admin_or_super),
):
    result = await db.execute(select(SHEMAUser).where(SHEMAUser.id == user_id))
    user = result.scalar_one_or_none()
    if not user:
        raise HTTPException(status_code=404, detail="SHEMA User not found")

    if current_user.role == UserRole.admin:
        from app.db.models import Admin
        admin_res = await db.execute(select(Admin).where(Admin.user_id == current_user.id))
        admin = admin_res.scalars().first()
        if not admin or admin.location_id != user.location_id:
            raise HTTPException(status_code=403, detail="Cannot delete user from a different location")

    await db.execute(delete(SHEMAAssignment).where(SHEMAAssignment.user_id == user_id))
    await db.delete(user)
    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/assignments/bulk", response_model=dict)
async def bulk_create_shema_assignments(
    payload: AssignmentBulkCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(verify_admin_or_super),
):
    if not payload.user_ids:
        raise HTTPException(status_code=400, detail="No users selected.")

    user_stmt = select(SHEMAUser).where(SHEMAUser.id.in_(payload.user_ids))
    user_result = await db.execute(user_stmt)
    valid_users = user_result.scalars().all()
    if len(valid_users) != len(payload.user_ids):
        raise HTTPException(status_code=404, detail="One or more users not found.")

    # Clear previous chart assignment for selected users before assigning new chart
    await db.execute(delete(SHEMAAssignment).where(SHEMAAssignment.user_id.in_(payload.user_ids)))

    created_count = 0
    for uid in payload.user_ids:
        new_assignment = SHEMAAssignment(
            user_id=uid,
            chart_id=payload.chart_id,
            chart_type=payload.chart_type,
            start_date=payload.start_date,
            end_date=payload.end_date,
        )
        db.add(new_assignment)
        created_count += 1

    try:
        await db.commit()
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

    return {"message": f"Successfully assigned chart to {created_count} SHEMA user(s)."}


@router.post("/assignments/bulk_remove", response_model=dict)
async def bulk_remove_shema_assignments(
    payload: AssignmentBulkRemove,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(verify_admin_or_super),
):
    if not payload.user_ids:
        raise HTTPException(status_code=400, detail="No users selected.")

    try:
        result = await db.execute(
            delete(SHEMAAssignment).where(SHEMAAssignment.user_id.in_(payload.user_ids))
        )
        await db.commit()
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=str(e))

    return {"message": f"Successfully removed assigned charts for {result.rowcount} SHEMA user(s)."}
