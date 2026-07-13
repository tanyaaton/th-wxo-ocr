"""
schemas.py — Pydantic schemas for request validation and response serialisation.
"""
from __future__ import annotations
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class QuotationCreate(BaseModel):
    """Payload accepted by POST /quotations (from dashboard form or WXO agent)."""
    quotation_number: str = Field(..., examples=["QT-2025-0047"])
    date: str = Field(..., examples=["July 14, 2025"])
    project_scope: str = Field(..., examples=["Cloud Migration Phase 1"])
    grand_total: str = Field(..., examples=["$34,000.00"])
    bill_to: str = Field(..., examples=["Clearwater Digital Inc., Ms. Rachel Torres, CTO"])
    address: str = Field(..., examples=["45 Market Street, Suite 800, San Francisco, CA 94105"])
    document_url: Optional[str] = Field(default=None, examples=["https://s3.amazonaws.com/..."])


class QuotationRead(BaseModel):
    """Response schema — includes server-assigned id and created_at timestamp."""
    id: int
    quotation_number: str
    date: str
    project_scope: str
    grand_total: str
    bill_to: str
    address: str
    document_url: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}
