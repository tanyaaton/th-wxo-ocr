"""
main.py — Quotation Extraction API
FastAPI entry point. Wires CORS, auth placeholder, and all quotation routes.
"""
from __future__ import annotations
import logging
import os
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import Depends, FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

import crud
import models
import schemas
from database import Base, engine, get_db

logger = logging.getLogger("quotation-api")

# ---------------------------------------------------------------------------
# Startup: create DB tables (idempotent — safe to call every restart)
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables ensured.")
    yield


app = FastAPI(
    title="Quotation Extraction API",
    version="0.1.0",
    description=(
        "Backend for the IBM-style Quotation Dashboard. "
        "Receives extracted quotation data from WatsonX Orchestrate "
        "and serves it to the React frontend."
    ),
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow the React dev server and the deployed frontend.
# Set FRONTEND_URL env var on Code Engine to the frontend's public URL,
# e.g. https://quotation-frontend.<random>.us-south.codeengine.appdomain.cloud
# ---------------------------------------------------------------------------
_FRONTEND_URL = os.getenv("FRONTEND_URL", "")
_cors_origins = ["http://localhost:3000", "http://localhost:5173"]
if _FRONTEND_URL:
    _cors_origins.append(_FRONTEND_URL.rstrip("/"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Auth placeholder — pass-through when API_KEY env var is unset (local dev).
# To enforce: set API_KEY=<secret> and the check below will activate.
# ---------------------------------------------------------------------------
_API_KEY = os.getenv("API_KEY")


def verify_api_key(x_api_key: Optional[str] = Header(default=None)):
    if _API_KEY and x_api_key != _API_KEY:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-API-Key header.",
        )
    if not _API_KEY:
        logger.debug("API_KEY not set — auth check skipped (local dev mode).")


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/", tags=["health"])
def health_check():
    """Health-check endpoint."""
    return {"status": "ok", "service": "quotation-extraction-api"}


@app.post(
    "/quotations",
    response_model=schemas.QuotationRead,
    status_code=status.HTTP_201_CREATED,
    tags=["quotations"],
    dependencies=[Depends(verify_api_key)],
)
def create_quotation(
    payload: schemas.QuotationCreate,
    db: Session = Depends(get_db),
):
    """
    Create a new quotation record.

    Called by:
    - The React dashboard manual-add form
    - WatsonX Orchestrate agent after extracting fields from a document
    """
    return crud.create_quotation(db, payload)


@app.get(
    "/quotations",
    response_model=list[schemas.QuotationRead],
    tags=["quotations"],
)
def list_quotations(db: Session = Depends(get_db)):
    """Return all quotation records, newest first."""
    return crud.get_quotations(db)


@app.get(
    "/quotations/{quotation_id}",
    response_model=schemas.QuotationRead,
    tags=["quotations"],
)
def get_quotation_endpoint(quotation_id: int, db: Session = Depends(get_db)):
    """Return a single quotation by ID."""
    record = crud.get_quotation(db, quotation_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Quotation not found.")
    return record


@app.delete(
    "/quotations/{quotation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    tags=["quotations"],
    dependencies=[Depends(verify_api_key)],
)
def delete_quotation(quotation_id: int, db: Session = Depends(get_db)):
    """Delete a quotation by ID."""
    deleted = crud.delete_quotation(db, quotation_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Quotation not found.")


# ---------------------------------------------------------------------------
# Serve the OpenAPI tool spec for WatsonX Orchestrate import.
# Route added here so WXO can fetch it directly from the running backend.
# ---------------------------------------------------------------------------
@app.get("/openapi-tool.json", include_in_schema=False)
def serve_openapi_tool():
    import pathlib
    spec_path = pathlib.Path(__file__).parent / "openapi-tool.json"
    if not spec_path.exists():
        raise HTTPException(status_code=404, detail="openapi-tool.json not yet generated.")
    return FileResponse(spec_path, media_type="application/json")
