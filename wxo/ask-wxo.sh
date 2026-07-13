#!/usr/bin/env bash
# =============================================================================
# ask-wxo.sh — Send a message to your WatsonX Orchestrate agent and print the
#              response to the terminal.
#
# Usage:
#   ./wxo/ask-wxo.sh "Your question here"
#
# Setup (first time):
#   1. Set your IBM Cloud API key:
#        export IBM_API_KEY="your-ibm-cloud-api-key"
#   2. Set your WXO instance URL and agent ID:
#        export WXO_URL="https://your-region.watsonxorchestrate.ibm.com"
#        export WXO_AGENT_ID="your-agent-id"
#   Or hard-code them in the CONFIG section below.
# =============================================================================

set -euo pipefail

# ---------------------------------------------------------------------------
# CONFIG — override via env vars or edit directly here
# ---------------------------------------------------------------------------
IBM_API_KEY="${IBM_API_KEY:-}"
WXO_URL="${WXO_URL:-https://YOUR_WXO_INSTANCE}"
WXO_AGENT_ID="${WXO_AGENT_ID:-YOUR_AGENT_ID}"
IAM_TOKEN_URL="https://iam.cloud.ibm.com/identity/token"
# ---------------------------------------------------------------------------

# Validate input
if [[ $# -lt 1 ]]; then
  echo "Usage: $0 \"Your question here\""
  exit 1
fi

USER_MESSAGE="$1"

# Validate config
if [[ -z "$IBM_API_KEY" ]]; then
  echo "Error: IBM_API_KEY is not set."
  echo "  Run: export IBM_API_KEY=\"your-ibm-cloud-api-key\""
  exit 1
fi

if [[ "$WXO_URL" == "https://YOUR_WXO_INSTANCE" ]]; then
  echo "Error: WXO_URL is not configured."
  echo "  Run: export WXO_URL=\"https://your-region.watsonxorchestrate.ibm.com\""
  exit 1
fi

if [[ "$WXO_AGENT_ID" == "YOUR_AGENT_ID" ]]; then
  echo "Error: WXO_AGENT_ID is not configured."
  echo "  Run: export WXO_AGENT_ID=\"your-agent-id\""
  exit 1
fi

# Step 1 — get IAM bearer token
echo "Authenticating with IBM Cloud IAM..." >&2
IAM_TOKEN=$(curl -s -X POST "$IAM_TOKEN_URL" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=urn:ibm:params:oauth:grant-type:apikey&apikey=${IBM_API_KEY}" \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

if [[ -z "$IAM_TOKEN" ]]; then
  echo "Error: Failed to obtain IAM token. Check your IBM_API_KEY."
  exit 1
fi
echo "Token acquired ✓" >&2

# Step 2 — send message to WXO agent
echo "Sending message to agent ${WXO_AGENT_ID}..." >&2
RESPONSE=$(curl -s -X POST "${WXO_URL}/v1/chat/completions" \
  -H "Authorization: Bearer ${IAM_TOKEN}" \
  -H "Content-Type: application/json" \
  -d "{
    \"agent_id\": \"${WXO_AGENT_ID}\",
    \"messages\": [{\"role\": \"user\", \"content\": $(python3 -c "import json,sys; print(json.dumps(sys.argv[1]))" "$USER_MESSAGE")}]
  }")

# Step 3 — print the agent's reply
echo ""
echo "=== Agent Response ==="
echo "$RESPONSE" \
  | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    print(data['choices'][0]['message']['content'])
except (KeyError, IndexError):
    # Fallback: pretty-print the full response if structure is unexpected
    print(json.dumps(data, indent=2))
except json.JSONDecodeError:
    print(sys.stdin.read())
"
