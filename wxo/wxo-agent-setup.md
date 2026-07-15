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
Record appears in React Dashboard
```

---

## Prerequisites

- Access to a WatsonX Orchestrate environment
- Backend is already deployed at:
  `https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud`

No ngrok or local backend required.

---

## Step 1 — Import the HTTP Tool into WatsonX Orchestrate

1. Log in to your WatsonX Orchestrate environment.
2. Navigate to **Skills & Apps → Add Skill → From API**.
3. Upload `wxo/api-spec.json` directly, or paste the live spec URL:
   ```
   https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud/openapi-tool.json
   ```
4. WXO will parse the spec and show the available operations (`createQuotation`, `listQuotations`, etc.).
5. Click **Add skill** — WXO registers the tool.

---

## Step 2 — Create / Configure the AI Agent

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

## Step 3 — Test the Integration

1. In WXO, start a conversation with the Quotation Extractor agent.
2. Provide the document URL — for example:
   ```
   Please extract the quotation from this document:
   https://wo-archer-storage-bucket-woprod.s3.amazonaws.com/uploaded_files/d19d70c4-4e29-443a-aee5-c3df076df174/quotation_1_modern_corporate.docx?AWSAccessKeyId=...
   ```
3. The agent should extract all 7 fields and call the `createQuotation` tool.
4. Verify the record was saved:
   ```bash
   curl https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud/quotations
   ```

---

## Step 4 — Verify with Sample Documents

Sample `.docx` files are in the `document/` directory:
- `document/quotation_1_modern_corporate.docx`
- `document/quotation_2_classic_formal.docx`

Upload these directly to WXO or reference them via a pre-signed S3 URL.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| WXO can't reach the backend | Verify the backend is healthy: `curl https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud/` |
| 422 Validation Error from API | Agent sent wrong field names — check the tool schema matches `QuotationCreate` in `wxo/api-spec.json` |
| Record not appearing in dashboard | Check the frontend `VITE_API_BASE_URL` points to the Code Engine URL |
| Backend returns 503 | App may have scaled to zero — retry after a few seconds (Code Engine cold start) |
