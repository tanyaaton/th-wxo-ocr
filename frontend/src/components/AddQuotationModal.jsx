import { useState } from 'react'
import {
  Modal,
  Form,
  TextInput,
  Grid,
  Column,
  InlineNotification,
  InlineLoading,
} from '@carbon/react'
import { createQuotation } from '../api/quotations'

const EMPTY_FORM = {
  quotation_number: '',
  date: '',
  project_scope: '',
  grand_total: '',
  bill_to: '',
  address: '',
  document_url: '',
}

export default function AddQuotationModal({ open, onClose, onSuccess }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)

  const REQUIRED = ['quotation_number', 'date', 'project_scope', 'grand_total', 'bill_to', 'address']

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  function validate() {
    const newErrors = {}
    REQUIRED.forEach((field) => {
      if (!form[field].trim()) newErrors[field] = 'This field is required.'
    })
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit() {
    if (!validate()) return
    setLoading(true)
    setApiError('')
    try {
      await createQuotation({
        ...form,
        document_url: form.document_url || null,
      })
      setForm(EMPTY_FORM)
      setErrors({})
      onSuccess()
      onClose()
    } catch (err) {
      setApiError(err.message || 'An unexpected error occurred.')
    } finally {
      setLoading(false)
    }
  }

  function handleClose() {
    setForm(EMPTY_FORM)
    setErrors({})
    setApiError('')
    onClose()
  }

  return (
    <Modal
      open={open}
      modalHeading="Add New Quotation"
      primaryButtonText={loading ? <InlineLoading description="Saving…" /> : 'Add Quotation'}
      secondaryButtonText="Cancel"
      onRequestSubmit={handleSubmit}
      onRequestClose={handleClose}
      onSecondarySubmit={handleClose}
      primaryButtonDisabled={loading}
      size="lg"
    >
      {apiError && (
        <InlineNotification
          kind="error"
          title="Error"
          subtitle={apiError}
          lowContrast
          style={{ marginBottom: '1rem' }}
        />
      )}
      <Form>
        <Grid fullWidth>
          <Column lg={8} md={4} sm={4}>
            <TextInput
              id="add-date"
              labelText="Date"
              placeholder="e.g. July 14, 2025"
              value={form.date}
              onChange={(e) => handleChange('date', e.target.value)}
              invalid={!!errors.date}
              invalidText={errors.date}
            />
          </Column>
          <Column lg={8} md={4} sm={4}>
            <TextInput
              id="add-quotation-number"
              labelText="Quotation Number"
              placeholder="e.g. QT-2025-0047"
              value={form.quotation_number}
              onChange={(e) => handleChange('quotation_number', e.target.value)}
              invalid={!!errors.quotation_number}
              invalidText={errors.quotation_number}
            />
          </Column>
          <Column lg={8} md={4} sm={4}>
            <TextInput
              id="add-project-scope"
              labelText="Project / Scope"
              placeholder="e.g. Cloud Migration Phase 1"
              value={form.project_scope}
              onChange={(e) => handleChange('project_scope', e.target.value)}
              invalid={!!errors.project_scope}
              invalidText={errors.project_scope}
            />
          </Column>
          <Column lg={8} md={4} sm={4}>
            <TextInput
              id="add-grand-total"
              labelText="Grand Total"
              placeholder="e.g. $34,000.00"
              value={form.grand_total}
              onChange={(e) => handleChange('grand_total', e.target.value)}
              invalid={!!errors.grand_total}
              invalidText={errors.grand_total}
            />
          </Column>
          <Column lg={16} md={8} sm={4}>
            <TextInput
              id="add-bill-to"
              labelText="Bill To"
              placeholder="Company name and contact"
              value={form.bill_to}
              onChange={(e) => handleChange('bill_to', e.target.value)}
              invalid={!!errors.bill_to}
              invalidText={errors.bill_to}
            />
          </Column>
          <Column lg={16} md={8} sm={4}>
            <TextInput
              id="add-address"
              labelText="Address"
              placeholder="Full billing address"
              value={form.address}
              onChange={(e) => handleChange('address', e.target.value)}
              invalid={!!errors.address}
              invalidText={errors.address}
            />
          </Column>
          <Column lg={16} md={8} sm={4}>
            <TextInput
              id="add-document-url"
              labelText="Document URL (optional)"
              helperText="Auto-populated by WatsonX Orchestrate. Leave blank for manual entries."
              placeholder="https://…"
              value={form.document_url}
              onChange={(e) => handleChange('document_url', e.target.value)}
            />
          </Column>
        </Grid>
      </Form>
    </Modal>
  )
}
