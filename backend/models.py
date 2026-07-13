"""
models.py — SQLAlchemy ORM model for Quotation records.
"""
from __future__ import annotations
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import String, DateTime
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class Quotation(Base):
    __tablename__ = "quotations"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    quotation_number: Mapped[str] = mapped_column(String(100))
    date: Mapped[str] = mapped_column(String(100))
    project_scope: Mapped[str] = mapped_column(String(500))
    grand_total: Mapped[str] = mapped_column(String(100))
    bill_to: Mapped[str] = mapped_column(String(500))
    address: Mapped[str] = mapped_column(String(500))
    # document_url is nullable — only populated when record comes from WXO agent
    document_url: Mapped[Optional[str]] = mapped_column(String(2048), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )
