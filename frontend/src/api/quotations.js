/**
 * api/quotations.js
 * Thin fetch wrappers for all backend /quotations endpoints.
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://application-8b.2cbwqavd66qn.eu-de.codeengine.appdomain.cloud'

export async function fetchQuotations() {
  const res = await fetch(`${BASE_URL}/quotations`)
  if (!res.ok) throw new Error(`GET /quotations failed: ${res.status}`)
  return res.json()
}

export async function fetchQuotation(id) {
  const res = await fetch(`${BASE_URL}/quotations/${id}`)
  if (!res.ok) throw new Error(`GET /quotations/${id} failed: ${res.status}`)
  return res.json()
}

export async function createQuotation(payload) {
  const res = await fetch(`${BASE_URL}/quotations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || `POST /quotations failed: ${res.status}`)
  }
  return res.json()
}

export async function deleteQuotation(id) {
  const res = await fetch(`${BASE_URL}/quotations/${id}`, { method: 'DELETE' })
  if (!res.ok) throw new Error(`DELETE /quotations/${id} failed: ${res.status}`)
}
