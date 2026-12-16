from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from typing import Literal
from datetime import datetime
from pathlib import Path
from contextlib import closing
import math

from backend.database import get_connection, create_table

from backend.auth import (
    authenticate_admin,
    create_access_token,
    verify_admin
)


# ==========================================
# 1. APPLICATION CONFIGURATION
# ==========================================

app = FastAPI(
    title="EcoTrack API",
    description="Smart Environmental Reporting System",
    version="3.0.0"
)

BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500"
    ],
    allow_methods=["*"],
    allow_headers=["*"]
)

create_table()


# ==========================================
# 2. DATA MODELS
# ==========================================

class Report(BaseModel):

    name: str = Field(min_length=1, max_length=100)

    location: str = Field(min_length=1, max_length=500)

    latitude: str = Field(default="", max_length=30)

    longitude: str = Field(default="", max_length=30)

    category: Literal[
        "Garbage Accumulation",
        "Water Pollution",
        "Plastic Waste",
        "Illegal Dumping",
        "Air Pollution",
        "Drainage Problem",
        "Deforestation",
        "Other"
    ]

    description: str = Field(
        min_length=1,
        max_length=2000
    )

    photo: str = Field(
        default="",
        max_length=1400000
    )


class StatusUpdate(BaseModel):

    status: Literal["Pending", "Resolved"]


class AdminLogin(BaseModel):

    username: str = Field(
        min_length=1,
        max_length=100
    )

    password: str = Field(
        min_length=1,
        max_length=1024
    )


# ==========================================
# 3. API HEALTH CHECK
# ==========================================

@app.get("/health")
def health():

    return {
        "status": "healthy",
        "application": "EcoTrack"
    }


# ==========================================
# 4. ADMIN LOGIN
# ==========================================

@app.post("/admin/login")
def admin_login(data: AdminLogin):

    if not authenticate_admin(
        data.username,
        data.password
    ):

        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    token = create_access_token(data.username)

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer"
    }


# ==========================================
# 5. VERIFY ADMINISTRATOR
# ==========================================

@app.get("/admin/me")
def admin_profile(admin=Depends(verify_admin)):

    return {
        "username": admin["sub"],
        "role": admin["role"]
    }


# ==========================================
# 6. VALIDATE GPS COORDINATES
# ==========================================

def validate_coordinates(latitude, longitude):

    if not latitude and not longitude:
        return

    try:

        lat = float(latitude)
        lon = float(longitude)

        if not math.isfinite(lat):
            raise ValueError()

        if not math.isfinite(lon):
            raise ValueError()

        if not -90 <= lat <= 90:
            raise ValueError()

        if not -180 <= lon <= 180:
            raise ValueError()

    except (ValueError, TypeError):

        raise HTTPException(
            status_code=400,
            detail="Invalid GPS coordinates"
        )


# ==========================================
# 7. SUBMIT ENVIRONMENTAL REPORT
# ==========================================

@app.post("/reports", status_code=201)
def submit_report(report: Report):

    validate_coordinates(
        report.latitude,
        report.longitude
    )

    if not all([
        report.name.strip(),
        report.location.strip(),
        report.description.strip()
    ]):

        raise HTTPException(
            status_code=400,
            detail="Required fields cannot be empty"
        )

    allowed_images = (
        "data:image/jpeg;base64,",
        "data:image/png;base64,",
        "data:image/webp;base64,",
        "data:image/gif;base64,"
    )

    if report.photo and not report.photo.startswith(
        allowed_images
    ):

        raise HTTPException(
            status_code=400,
            detail="Unsupported image format"
        )

    with closing(get_connection()) as conn:

        cursor = conn.execute(
            """
            INSERT INTO reports
            (
                name,
                location,
                latitude,
                longitude,
                category,
                description,
                photo,
                status,
                date
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                report.name.strip(),
                report.location.strip(),
                report.latitude,
                report.longitude,
                report.category,
                report.description.strip(),
                report.photo,
                "Pending",
                datetime.now().strftime("%d/%m/%Y")
            )
        )

        report_id = cursor.lastrowid

        conn.commit()

    return {
        "message": "Report submitted successfully",
        "id": report_id
    }


# ==========================================
# 8. PUBLIC REPORTS - PRIVACY PROTECTION
# ==========================================

@app.get("/reports")
def get_reports():

    with closing(get_connection()) as conn:

        reports = conn.execute(
            """
            SELECT id, latitude, longitude,
                   category, status, date
            FROM reports
            ORDER BY id DESC
            """
        ).fetchall()

    public_reports = []

    for report in reports:

        item = dict(report)

        # Hide personal information from public users

        item["name"] = "Anonymous Citizen"

        item["photo"] = ""

        item["description"] = (
            "Detailed report available to administrators."
        )

        item["location"] = "Reported area"

        # Display approximate coordinates only

        try:

            lat = float(item["latitude"])
            lon = float(item["longitude"])

            if (
                math.isfinite(lat)
                and math.isfinite(lon)
                and -90 <= lat <= 90
                and -180 <= lon <= 180
            ):

                item["latitude"] = str(round(lat, 2))
                item["longitude"] = str(round(lon, 2))

                item["location"] = (
                    item["latitude"] + ", " +
                    item["longitude"]
                )

            else:

                item["latitude"] = ""
                item["longitude"] = ""

        except (ValueError, TypeError):

            item["latitude"] = ""
            item["longitude"] = ""

        public_reports.append(item)

    return public_reports


# ==========================================
# 9. ADMIN ONLY - VIEW COMPLETE REPORTS
# ==========================================

@app.get("/admin/reports")
def get_admin_reports(admin=Depends(verify_admin)):

    with closing(get_connection()) as conn:

        reports = conn.execute(
            "SELECT * FROM reports ORDER BY id DESC"
        ).fetchall()

    return [dict(report) for report in reports]


# ==========================================
# 10. ADMIN ONLY - UPDATE REPORT STATUS
# ==========================================

@app.put("/reports/{report_id}/status")
def update_status(
    report_id: int,
    data: StatusUpdate,
    admin=Depends(verify_admin)
):

    with closing(get_connection()) as conn:

        cursor = conn.execute(
            "UPDATE reports SET status = ? WHERE id = ?",
            (data.status, report_id)
        )

        updated = cursor.rowcount

        conn.commit()

    if updated == 0:

        raise HTTPException(
            status_code=404,
            detail="Report not found"
        )

    return {
        "message": "Status updated successfully",
        "updated_by": admin["sub"]
    }


# ==========================================
# 11. DASHBOARD STATISTICS
# ==========================================

@app.get("/dashboard")
def dashboard():

    with closing(get_connection()) as conn:

        total = conn.execute(
            "SELECT COUNT(*) FROM reports"
        ).fetchone()[0]

        pending = conn.execute(
            "SELECT COUNT(*) FROM reports "
            "WHERE status = 'Pending'"
        ).fetchone()[0]

        resolved = conn.execute(
            "SELECT COUNT(*) FROM reports "
            "WHERE status = 'Resolved'"
        ).fetchone()[0]

    return {
        "total": total,
        "pending": pending,
        "resolved": resolved
    }


# ==========================================
# 12. SERVE FRONTEND WEBSITE
# ==========================================

app.mount(
    "/",
    StaticFiles(
        directory=str(FRONTEND_DIR),
        html=True
    ),
    name="frontend"
)


# ==========================================
# END OF ECOTRACK BACKEND
# ==========================================