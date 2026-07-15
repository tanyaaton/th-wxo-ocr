# Deploying the Backend to IBM Code Engine

This guide walks through building the container image with Podman, pushing it to Docker Hub, and deploying it as a Code Engine application.

## Current Deployment

The backend is already live at:
```
https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud
```
- **Docker Hub image:** `docker.io/fishdemo2025/quotation-backend:latest`
- **Code Engine project:** `ce-691000zyv1` (region: `eu-de`)
- **Code Engine app name:** `application-8b`

---

## Prerequisites

| Tool | Install |
|------|---------|
| IBM Cloud CLI | https://cloud.ibm.com/docs/cli |
| Code Engine plugin | `ibmcloud plugin install code-engine` |
| Podman | https://podman.io/docs/installation — macOS: `brew install podman` |
| Docker Hub account | https://hub.docker.com |

---

## Re-deploying After Code Changes

Run these commands from the **repo root**.

### 1 — Build the image

> Always use `--platform linux/amd64` — Code Engine runs on amd64. Without this flag the image built on Apple Silicon (arm64) will crash on startup.

```bash
podman build \
  --platform linux/amd64 \
  -t docker.io/fishdemo2025/quotation-backend:latest \
  ./backend
```

### 2 — Push to Docker Hub

```bash
podman push docker.io/fishdemo2025/quotation-backend:latest
```

### 3 — Update the Code Engine application

```bash
# Target the right account / region / project
ibmcloud login --sso
ibmcloud target -r eu-de -g eid-6a57160a0cfb9b5a5a0f16f2
ibmcloud ce project select --name ce-691000zyv1

# Deploy the new image
ibmcloud ce app update \
  --name application-8b \
  --image docker.io/fishdemo2025/quotation-backend:latest \
  --port 8080
```

### 4 — Verify

```bash
curl https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud/
# Expected: {"status":"ok","service":"quotation-extraction-api"}

curl https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud/quotations
# Expected: [...] or []
```

---

## First-Time Deployment (new environment)

### 1 — Log in and set up Podman

```bash
ibmcloud login --sso
podman machine init   # only needed once
podman machine start
podman login docker.io
```

### 2 — Build and push

```bash
podman build \
  --platform linux/amd64 \
  -t docker.io/<DOCKERHUB_USERNAME>/quotation-backend:latest \
  ./backend

podman push docker.io/<DOCKERHUB_USERNAME>/quotation-backend:latest
```

### 3 — Create a Code Engine project

```bash
ibmcloud ce project create --name quotation-project
ibmcloud ce project select --name quotation-project
```

### 4 — Give Code Engine access to Docker Hub

```bash
ibmcloud ce registry create \
  --name dockerhub-secret \
  --server docker.io \
  --username <DOCKERHUB_USERNAME> \
  --password <DOCKERHUB_ACCESS_TOKEN>
```

> Generate a Docker Hub access token at https://hub.docker.com/settings/security

### 5 — Create the application

```bash
ibmcloud ce application create \
  --name quotation-backend \
  --image docker.io/<DOCKERHUB_USERNAME>/quotation-backend:latest \
  --registry-secret dockerhub-secret \
  --port 8080 \
  --min-scale 1 \
  --max-scale 3 \
  --cpu 0.25 \
  --memory 0.5G \
  --env DATABASE_URL=sqlite:///./quotations.db \
  --env API_KEY=<strong-random-secret> \
  --env FRONTEND_URL=https://<your-frontend-url>
```

> Generate a strong API key: `python3 -c "import secrets; print(secrets.token_hex(32))"`

---

## Environment Variables Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite:///./quotations.db` | SQLite for containers. Change to `postgresql://...` for persistence. |
| `API_KEY` | *(unset = no auth)* | Set to enforce `X-API-Key` header on write endpoints (`POST`, `DELETE`). |
| `FRONTEND_URL` | *(unset)* | Public URL of the React frontend. Added to CORS `allow_origins` at startup. |

---

## Switching to PostgreSQL (Optional)

IBM Cloud Databases for PostgreSQL pairs well with Code Engine:

```bash
ibmcloud ce application update \
  --name application-8b \
  --env DATABASE_URL="postgresql://user:pass@host:port/dbname"
```

No code changes required — SQLAlchemy handles both databases.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `SSL_ERROR_SYSCALL` from macOS curl | macOS LibreSSL bug — use `python3 -c "import urllib.request; ..."` or test from Linux |
| App returns 503 / TLS drop | Check port: Code Engine requires `--port 8080`. Verify with `ibmcloud ce app get --name application-8b` |
| `ImagePullBackOff` | Check the registry secret: `ibmcloud ce registry list` |
| App crashes on startup | Check logs: `ibmcloud ce application logs --name application-8b` |
| CORS errors from frontend | Add the frontend URL via `--env FRONTEND_URL=<url>` and redeploy |
| SQLite data lost on restart | Expected — SQLite is ephemeral in containers. Migrate to PostgreSQL for persistence. |
