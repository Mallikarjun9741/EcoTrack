from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Literal
from datetime import datetime

from backend.database import get_connection, create_table

from backend.auth import (
    authenticate_admin,
    create_access_token,
    verify_admin
)


# ==========================================
# APPLICATION CONFIGURATION
# ==========================================

app = FastAPI(
    title="EcoTrack API",
    description="Smart Environmental Reporting System",
    version="2.0.0"
)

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
# DATA MODELS
# ==========================================

class Report(BaseModel):

    name: str = Field(min_length=1)
    location: str = Field(min_length=1)
    latitude: str = ""
    longitude: str = ""
    category: str = Field(min_length=1)
    description: str = Field(min_length=1)
    photo: str = Field(default="", max_length=1400000)


class StatusUpdate(BaseModel):

    status: Literal["Pending", "Resolved"]


class AdminLogin(BaseModel):

    username: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=1, max_length=1024)


# ==========================================
# HOME ENDPOINT
# ==========================================

@app.get("/")
def home():

    return {
        "message": "Welcome to EcoTrack Backend",
        "status": "Running"
    }


@app.get("/health")
def health():

    return {"status": "healthy"}


# ==========================================
# ADMIN LOGIN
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
# VERIFY ADMINISTRATOR
# ==========================================

@app.get("/admin/me")
def admin_profile(admin=Depends(verify_admin)):

    return {
        "username": admin["sub"],
        "role": admin["role"]
    }


# ==========================================
# SUBMIT ENVIRONMENTAL REPORT
# ==========================================

@app.post("/reports", status_code=201)
def submit_report(report: Report):

    conn = get_connection()

    cursor = conn.execute(
        """
        INSERT INTO reports
        (
            name, location, latitude,
            longitude, category, description,
            photo, status, date
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            report.name,
            report.location,
            report.latitude,
            report.longitude,
            report.category,
            report.description,
            report.photo,
            "Pending",
            datetime.now().strftime("%d/%m/%Y")
        )
    )

    report_id = cursor.lastrowid

    conn.commit()
    conn.close()

    return {
        "message": "Report submitted successfully",
        "id": report_id
    }


# ==========================================
# DISPLAY ALL REPORTS
# ==========================================

@app.get("/reports")
def get_reports():

    conn = get_connection()

    reports = conn.execute(
        "SELECT * FROM reports ORDER BY id DESC"
    ).fetchall()

    conn.close()

    return [dict(report) for report in reports]


# ==========================================
# ADMIN ONLY - UPDATE REPORT STATUS
# ==========================================

@app.put("/reports/{report_id}/status")
def update_status(
    report_id: int,
    data: StatusUpdate,
    admin=Depends(verify_admin)
):

    conn = get_connection()

    cursor = conn.execute(
        "UPDATE reports SET status = ? WHERE id = ?",
        (data.status, report_id)
    )

    updated = cursor.rowcount

    conn.commit()
    conn.close()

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
# DASHBOARD STATISTICS
# ==========================================

@app.get("/dashboard")
def dashboard():

    conn = get_connection()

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

    conn.close()

    return {
        "total": total,
        "pending": pending,
        "resolved": resolved
    }