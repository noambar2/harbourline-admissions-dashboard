"""
Example database schema. Adapt the table/column names to your real database — the API
layer (services.py, routers/) only relies on the fields used there.

    frameworks ──┬── frameworks (parent_id: a tree of any depth: branch → section → office → team …)
                 ├── indicators (a lowest-level framework measures one KPI)
                 ├── framework_scores (score per framework per date)
                 └── tasks ── candidates (applicants)
    indicators ── professional_fields, application_channels
    users, announcements
"""
from datetime import date, datetime
from typing import List, Optional

from sqlalchemy import Boolean, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base


class Framework(Base):
    """A row in the Tasks table / a bar in the Faculties chart. Lowest-level rows have tasks."""

    __tablename__ = "frameworks"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    parent_id: Mapped[Optional[str]] = mapped_column(ForeignKey("frameworks.id"), index=True)
    # 'faculties' or 'central' — the All admissions / Faculties / Central office toggle.
    scope: Mapped[str] = mapped_column(String(16), default="faculties")
    sort_order: Mapped[int] = mapped_column(Integer, default=0)
    sla_days: Mapped[Optional[int]] = mapped_column(Integer)
    weight_pct: Mapped[float] = mapped_column(Float, default=0)
    indicator_id: Mapped[Optional[str]] = mapped_column(ForeignKey("indicators.id"))

    parent: Mapped[Optional["Framework"]] = relationship(remote_side=[id], back_populates="children")
    children: Mapped[List["Framework"]] = relationship(back_populates="parent", order_by="Framework.sort_order")
    indicator: Mapped[Optional["Indicator"]] = relationship()


class ProfessionalField(Base):
    """Admissions area"""

    __tablename__ = "professional_fields"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200))


class ApplicationChannel(Base):
    """Application channel"""

    __tablename__ = "application_channels"
    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200))


class Indicator(Base):
    """KPI — shown in the ⓘ tooltip of the table."""

    __tablename__ = "indicators"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text)  # What it measures
    handling: Mapped[str] = mapped_column(Text)  # How to action it
    classification: Mapped[str] = mapped_column(String(16))  # 'processes' | 'routine'
    professional_field_id: Mapped[Optional[str]] = mapped_column(ForeignKey("professional_fields.id"))
    channel_id: Mapped[Optional[str]] = mapped_column(ForeignKey("application_channels.id"))
    penalty: Mapped[int] = mapped_column(Integer, default=0)  # Penalty
    note: Mapped[Optional[str]] = mapped_column(Text)

    professional_field: Mapped[Optional[ProfessionalField]] = relationship()


class FrameworkScore(Base):
    """Score per framework per date (typically written by a nightly job)."""

    __tablename__ = "framework_scores"

    framework_id: Mapped[str] = mapped_column(ForeignKey("frameworks.id"), primary_key=True)
    day: Mapped[date] = mapped_column("date", Date, primary_key=True)
    score: Mapped[float] = mapped_column(Float)
    parent_score: Mapped[Optional[float]] = mapped_column(Float)  # Parent score


class Candidate(Base):
    """Applicant — the person a task is about."""

    __tablename__ = "candidates"

    student_id: Mapped[str] = mapped_column(String(16), primary_key=True)  # Student ID
    id_number: Mapped[str] = mapped_column(String(16), index=True)  # Application number
    full_name: Mapped[str] = mapped_column(String(200), index=True)
    track: Mapped[Optional[str]] = mapped_column(String(100))  # Entry pathway
    campus: Mapped[Optional[str]] = mapped_column(String(100))  # Campus
    major: Mapped[Optional[str]] = mapped_column(String(100))  # Course
    intake: Mapped[Optional[str]] = mapped_column(String(100))  # Intake
    study_start: Mapped[Optional[date]] = mapped_column(Date)  # Study start date
    study_end: Mapped[Optional[date]] = mapped_column(Date)  # Expected completion


class Task(Base):
    """Task. Open = started and not yet ended at the selected date."""

    __tablename__ = "tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    framework_id: Mapped[str] = mapped_column(ForeignKey("frameworks.id"), index=True)
    student_id: Mapped[str] = mapped_column(ForeignKey("candidates.student_id"), index=True)
    start_date: Mapped[date] = mapped_column(Date, index=True)
    end_date: Mapped[Optional[date]] = mapped_column(Date)
    sla_days: Mapped[int] = mapped_column(Integer)
    pause_end_date: Mapped[Optional[date]] = mapped_column(Date)
    pause_reason: Mapped[Optional[str]] = mapped_column(String(200))
    is_parent: Mapped[bool] = mapped_column(Boolean, default=False)  # Parent task

    candidate: Mapped[Candidate] = relationship()


class User(Base):
    __tablename__ = "users"

    employee_id: Mapped[str] = mapped_column(String(16), primary_key=True)
    full_name: Mapped[str] = mapped_column(String(200))
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)


class Announcement(Base):
    __tablename__ = "announcements"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[Optional[str]] = mapped_column(String(80))
    message: Mapped[str] = mapped_column(String(500))
    severity: Mapped[str] = mapped_column(String(16))  # 'info' | 'warning'
    created_at: Mapped[datetime] = mapped_column(DateTime)
    expires_at: Mapped[datetime] = mapped_column(DateTime, index=True)
    created_by_id: Mapped[str] = mapped_column(ForeignKey("users.employee_id"))

    created_by: Mapped[User] = relationship()
