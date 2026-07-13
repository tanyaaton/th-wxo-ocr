# WatsonX Orchestrate Agent — Setup Guide

This guide walks through configuring the WatsonX Orchestrate (WXO) AI agent to extract quotation fields from uploaded documents and save them to the Quotation Manager backend.

---

## Overview

```
User uploads document to WXO
        │
        ▼
WXO Agent reads document, extracts 7 fields
        │
        ▼
Agent calls POST /quotations (HTTP Tool)
        │
        ▼
Record appears in React Dashboard at localhost:3000
```

---

## Prerequisites

- Access to a WatsonX Orchestrate environment
- Backend running locally (`uvicorn main:app --reload --port 8000`)
- Frontend running locally (`npm run dev` from `frontend/`)
- [ngrok](https://ngrok.com/) installed (free account sufficient)

---

## Step 1 — Expose the Local Backend via ngrok

WatsonX Orchestrate needs a publicly reachable URL to call the backend.

```bash
# In a separate terminal — keep this running
ngrok http 8000
```

ngrok will output a URL like:
```
Forwarding  https://abc123.ngrok-free.app -> http://localhost:8000
```

Copy the **https** URL — you'll need it in the next step.

---

## Step 2 — Update the OpenAPI Tool Spec

Edit `wxo/api-spec.json` and replace the placeholder server URL (also update `wxo/url.txt` with the same value):

```json
"servers": [
  {
    "url": "https://abc123.ngrok-free.app"
  }
]
```

The spec is also served live at:
```
http://localhost:8000/openapi-tool.json
```
or via ngrok:
```
https://abc123.ngrok-free.app/openapi-tool.json
```

---

## Step 3 — Import the HTTP Tool into WatsonX Orchestrate

1. Log in to your WatsonX Orchestrate environment.
2. Navigate to **Skills & Apps → Add Skill → From API**.
3. Paste the ngrok URL for the spec:
   ```
   https://abc123.ngrok-free.app/openapi-tool.json
   ```
4. WXO will parse the spec and show the `createQuotation` operation.
5. Click **Add skill** — WXO registers the tool.

---

## Step 4 — Create / Configure the AI Agent

1. In WXO, navigate to **AI Agents → Create Agent**.
2. Give it a name, e.g. `Quotation Extractor`.
3. Add the `createQuotation` skill to the agent's tool list.
4. Set the **Agent Instructions** (system prompt) to the following:

---

### Agent System Prompt

```
You are a Quotation Extraction Agent. Your job is to read a quotation document 
and extract the following fields precisely as they appear:

1. quotation_number  — The unique quotation ID (e.g. QT-2025-0047)
2. date              — The quotation date (e.g. July 14, 2025)
3. project_scope     — The project name or scope description
4. grand_total       — The total amount including currency symbol (e.g. $34,000.00)
5. bill_to           — The billing recipient: company name and contact person
6. address           — The full billing address
7. document_url      — The URL of the document you were given (pass it through as-is)

After extracting all fields, call the createQuotation tool to save the record.
Do not invent or approximate field values. If a field is not found, omit it from 
the request (document_url is optional).
```

---

## Step 5 — Test the Integration

1. In WXO, start a conversation with the Quotation Extractor agent.
2. Provide the document URL — for example:
   ```
   Please extract the quotation from this document:
   https://wo-archer-storage-bucket-woprod.s3.amazonaws.com/uploaded_files/d19d70c4-4e29-443a-aee5-c3df076df174/quotation_1_modern_corporate.docx?AWSAccessKeyId=...
   ```
3. The agent should extract all 7 fields and call the `createQuotation` tool.
4. Open the dashboard at **http://localhost:3000** — the new record should appear immediately in the table tagged **WXO Agent**.

---

## Step 6 — Verify with Sample Documents

Sample `.docx` files are in the `document/` directory:
- `document/quotation_1_modern_corporate.docx`
- `document/quotation_2_classic_formal.docx`

You can upload these directly to WXO or reference them via a pre-signed URL.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| WXO can't reach the backend | Check ngrok is running and the URL in `openapi-tool.json` is current |
| 422 Validation Error from API | Agent sent wrong field names — check the tool schema matches `QuotationCreate` |
| Record not appearing in dashboard | Check backend is running and frontend `VITE_API_BASE_URL` points to the right host |
| ngrok session expired | Free ngrok sessions expire every 2 hours — restart ngrok and update the server URL |

---

## Production Deployment (Future)

When the backend is deployed to IBM Code Engine:
1. Replace the ngrok URL in WXO's tool configuration with the Code Engine application URL.
2. Set `API_KEY` in Code Engine environment variables.
3. Add `X-API-Key: <your-secret>` to the WXO tool's authentication header configuration.
