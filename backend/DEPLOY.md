# Deploying the Backend to IBM Code Engine

This guide walks through building the container image with Podman, pushing it to IBM Container Registry (ICR), and deploying it as a Code Engine application.

---

## Prerequisites

| Tool | Install |
|------|---------|
| IBM Cloud CLI | https://cloud.ibm.com/docs/cli |
| Code Engine plugin | `ibmcloud plugin install code-engine` |
| Container Registry plugin | `ibmcloud plugin install container-registry` |
| Podman | https://podman.io/docs/installation — macOS: `brew install podman` |

---

## Step 1 — Log in to IBM Cloud

```bash
ibmcloud login --sso
# Follow the browser prompt, paste the one-time passcode back in the terminal

# If your account has multiple resource groups, target the right one:
ibmcloud target -g Default
```

---

## Step 2 — Set Up IBM Container Registry

```bash
# Log Podman into ICR
ibmcloud cr login --client podman

# Create a namespace (once per account — skip if you already have one)
ibmcloud cr namespace-add quotation-app

# Verify
ibmcloud cr namespace-list
```

---

## Step 3 — Build & Push the Container Image

Run these commands from the **project root** (not inside `backend/`):

```bash
# Build — tags the image for ICR
podman build \
  -t icr.io/quotation-app/quotation-backend:latest \
  ./backend

# Push to ICR
podman push icr.io/quotation-app/quotation-backend:latest
```

> **Apple Silicon (M1/M2/M3)?** Build for `linux/amd64` so it runs on Code Engine:
> ```bash
> podman build \
>   --platform linux/amd64 \
>   -t icr.io/quotation-app/quotation-backend:latest \
>   ./backend
>
> podman push icr.io/quotation-app/quotation-backend:latest
> ```
>
> If you see `Error: no podman machine is running`, start the Podman VM first:
> ```bash
> podman machine init   # only needed once
> podman machine start
> ```

---

## Step 4 — Create a Code Engine Project

```bash
# Create a project (once — skip if you already have one)
ibmcloud ce project create --name quotation-project

# Target it for all subsequent ce commands
ibmcloud ce project select --name quotation-project
```

---

## Step 5 — Give Code Engine Access to ICR

Code Engine needs an IAM service ID with pull rights to read your image.

```bash
# Create a registry secret (replace REGION with e.g. us-south)
ibmcloud ce registry create \
  --name icr-secret \
  --server icr.io \
  --username iamapikey \
  --password $(ibmcloud iam api-key-create ce-icr-key --output json | python3 -c "import sys,json; print(json.load(sys.stdin)['apikey'])")
```

---

## Step 6 — Create the Code Engine Application

```bash
ibmcloud ce application create \
  --name quotation-backend \
  --image icr.io/quotation-app/quotation-backend:latest \
  --registry-secret icr-secret \
  --port 8000 \
  --min-scale 1 \
  --max-scale 3 \
  --cpu 0.25 \
  --memory 0.5G \
  --env DATABASE_URL=sqlite:///./quotations.db \
  --env API_KEY=changeme
```

> **Important — change `API_KEY`** to a strong random secret before deploying.
> Generate one with: `python3 -c "import secrets; print(secrets.token_hex(32))"`

Once deployed, Code Engine prints the public URL:
```
https://quotation-backend.<random>.us-south.codeengine.appdomain.cloud
```

Copy that URL — you need it for the next two steps.

---

## Step 7 — Record the URL

1. Paste the URL into [`wxo/url.txt`](../wxo/url.txt):
   ```
   https://quotation-backend.<random>.us-south.codeengine.appdomain.cloud
   ```

2. Update `servers[0].url` in [`wxo/api-spec.json`](../wxo/api-spec.json) to the same value.

3. Update the frontend environment variable (create `frontend/.env.production`):
   ```
   VITE_API_BASE_URL=https://quotation-backend.<random>.us-south.codeengine.appdomain.cloud
   ```

---

## Step 8 — Verify the Deployment

```bash
# Check the app status
ibmcloud ce application get --name quotation-backend

# Hit the health endpoint
curl https://quotation-backend.<random>.us-south.codeengine.appdomain.cloud/
# Expected: {"status":"ok","service":"quotation-extraction-api"}

# List quotations
curl https://quotation-backend.<random>.us-south.codeengine.appdomain.cloud/quotations
# Expected: []
```

---

## Updating the Application (Re-deploy)

After making code changes:

```bash
# Rebuild and push
podman build -t icr.io/quotation-app/quotation-backend:latest ./backend
podman push icr.io/quotation-app/quotation-backend:latest

# Trigger a new revision in Code Engine
ibmcloud ce application update \
  --name quotation-backend \
  --image icr.io/quotation-app/quotation-backend:latest
```

---

## Environment Variables Reference

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite:///./quotations.db` | SQLite for now. Change to `postgresql://...` for a managed DB. |
| `API_KEY` | *(unset = no auth)* | Set to a secret string to enforce `X-API-Key` header on write endpoints. |

---

## Switching to PostgreSQL (Optional)

IBM Cloud Databases for PostgreSQL pairs well with Code Engine:

```bash
# After provisioning an IBM Cloud Databases for PostgreSQL instance,
# get the connection string from the service credentials and update:
ibmcloud ce application update \
  --name quotation-backend \
  --env DATABASE_URL="postgresql://user:pass@host:port/dbname"
```

No code changes required — SQLAlchemy handles the rest.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `ImagePullBackOff` | Check the registry secret: `ibmcloud ce registry list` |
| `502 Bad Gateway` | App crashed on startup — check logs: `ibmcloud ce application logs --name quotation-backend` |
| CORS errors from frontend | Add the frontend's Code Engine URL to `allow_origins` in `main.py` and re-deploy |
| SQLite data lost on restart | Expected — SQLite is ephemeral in containers. Migrate to PostgreSQL for persistence. |
