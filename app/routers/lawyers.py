import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

from app.rag.embed import index_lawyer_profile, search_lawyers_vector
from app.verify.records import (
    create_lawyer_profile,
    get_lawyer_by_email,
    get_lawyer_by_id,
    verify_password,
)

router = APIRouter(prefix="/lawyers", tags=["lawyers"])


class LawyerRegisterRequest(BaseModel):
    full_name: str = Field(..., description="Full legal name as registered with Bar Council")
    email: str = Field(..., description="Email address for login")
    password: str = Field(..., min_length=4, description="Account password")
    bar_enrollment_no: str = Field(..., description="Official Bar Council enrollment number")
    state_bar_council: str = Field(..., description="State Bar Council")
    year_of_enrollment: Optional[str] = "2020"
    primary_practice_area: Optional[str] = "Constitutional Law & Writs"
    primary_court: Optional[str] = "High Court"
    contact_phone: Optional[str] = ""
    bio: Optional[str] = ""


class LawyerLoginRequest(BaseModel):
    email: str = Field(..., description="Email address or Bar enrollment number")
    password: str = Field(..., description="Account password")


@router.post("/register")
@router.post("/signup")
async def register_lawyer(req: LawyerRegisterRequest):
    if not req.full_name.strip() or not req.email.strip() or not req.password:
        raise HTTPException(status_code=400, detail="Missing required advocate registration fields")

    lawyer_id = f"lawyer_{uuid.uuid4().hex[:10]}"
    try:
        profile = create_lawyer_profile(
            lawyer_id=lawyer_id,
            full_name=req.full_name,
            email=req.email,
            password=req.password,
            bar_enrollment_no=req.bar_enrollment_no,
            state_bar_council=req.state_bar_council,
            year_of_enrollment=req.year_of_enrollment or "2020",
            primary_practice_area=req.primary_practice_area or "Constitutional Law & Writs",
            primary_court=req.primary_court or "High Court",
            contact_phone=req.contact_phone or "",
            bio=req.bio or "",
        )
    except ValueError as e:
        if "EMAIL_ALREADY_EXISTS" in str(e):
            raise HTTPException(status_code=409, detail="An advocate account with this email already exists")
        raise HTTPException(status_code=400, detail=str(e))

    # Index into Chroma vector collection lawyers_db
    try:
        index_lawyer_profile(
            lawyer_id=lawyer_id,
            full_name=profile["full_name"],
            bar_enrollment_no=profile["bar_enrollment_no"],
            state_bar_council=profile["state_bar_council"],
            primary_practice_area=profile["primary_practice_area"],
            primary_court=profile["primary_court"],
            contact_phone=profile["contact_phone"],
            email=profile["email"],
            bio=profile["bio"],
        )
    except Exception as e:
        print("Warning: vector indexing for lawyer failed:", e)

    return {
        "success": True,
        "token": f"tok_{uuid.uuid4().hex[:16]}",
        "lawyer": profile,
    }


@router.post("/login")
async def login_lawyer(req: LawyerLoginRequest):
    lawyer = get_lawyer_by_email(req.email)
    if not lawyer:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not verify_password(req.password, lawyer["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    profile = {
        "lawyer_id": lawyer["lawyer_id"],
        "full_name": lawyer["full_name"],
        "email": lawyer["email"],
        "bar_enrollment_no": lawyer["bar_enrollment_no"],
        "state_bar_council": lawyer["state_bar_council"],
        "year_of_enrollment": lawyer.get("year_of_enrollment", ""),
        "primary_practice_area": lawyer.get("primary_practice_area", ""),
        "primary_court": lawyer.get("primary_court", ""),
        "contact_phone": lawyer.get("contact_phone", ""),
        "bio": lawyer.get("bio", ""),
        "created_at": lawyer.get("created_at", ""),
    }

    return {
        "success": True,
        "token": f"tok_{uuid.uuid4().hex[:16]}",
        "lawyer": profile,
    }


@router.post("/logout")
async def logout_lawyer():
    return {
        "success": True,
        "message": "Successfully logged out",
    }


@router.get("/search")
async def search_lawyers(q: str = Query(..., min_length=2)):
    results = search_lawyers_vector(query=q, limit=10)
    return {
        "query": q,
        "total": len(results),
        "results": results,
    }
