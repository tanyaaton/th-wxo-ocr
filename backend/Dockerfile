# ============================================================
# Dockerfile — Quotation Extraction Backend
# Build:  podman build -t quotation-backend .
# Run:    podman run -p 8000:8000 quotation-backend
#
# For IBM Code Engine deployment:
#   1. Push image to Docker Hub (see DEPLOY.md)
#   2. Create a Code Engine application pointing at the image
#   3. Set environment variables: DATABASE_URL, API_KEY
# ============================================================

FROM python:3.11-slim

WORKDIR /app

# Install dependencies first (layer-cached unless requirements.txt changes)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application source
COPY . .

# Expose the API port (Code Engine requires 8080)
EXPOSE 8080

# Start Uvicorn — single worker for SQLite; swap to gunicorn+workers for PostgreSQL
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080"]
