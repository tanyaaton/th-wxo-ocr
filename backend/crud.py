"""
crud.py — Database operations for Quotation records.
"""
from __future__ import annotations
from typing import Optional
from sqlalchemy.orm import Session
from models import Quotation
from schemas import QuotationCreate


def create_quotation(db: Session, payload: QuotationCreate) -> Quotation:
    record = Quotation(**payload.model_dump())
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def get_quotations(db: Session) -> list[Quotation]:
    """Return all quotations ordered by most-recently created first."""
    return db.query(Quotation).order_by(Quotation.created_at.desc()).all()


def get_quotation(db: Session, quotation_id: int) -> Optional[Quotation]:
    return db.query(Quotation).filter(Quotation.id == quotation_id).first()


def delete_quotation(db: Session, quotation_id: int) -> bool:
    record = db.query(Quotation).filter(Quotation.id == quotation_id).first()
    if record is None:
        return False
    db.delete(record)
    db.commit()
    return True
