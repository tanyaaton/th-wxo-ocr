import {
  Modal,
  StructuredListWrapper,
  StructuredListHead,
  StructuredListRow,
  StructuredListCell,
  StructuredListBody,
  Tag,
  Link,
} from '@carbon/react'

const FIELD_LABELS = [
  ['Quotation Number', 'quotation_number'],
  ['Date', 'date'],
  ['Project / Scope', 'project_scope'],
  ['Grand Total', 'grand_total'],
  ['Bill To', 'bill_to'],
  ['Address', 'address'],
]

export default function QuotationDetailModal({ open, onClose, quotation }) {
  if (!quotation) return null

  return (
    <Modal
      open={open}
      onRequestClose={onClose}
      modalHeading={`Quotation ${quotation.quotation_number}`}
      passiveModal
      size="md"
    >
      <StructuredListWrapper>
        <StructuredListHead>
          <StructuredListRow head>
            <StructuredListCell head>Field</StructuredListCell>
            <StructuredListCell head>Value</StructuredListCell>
          </StructuredListRow>
        </StructuredListHead>
        <StructuredListBody>
          {FIELD_LABELS.map(([label, key]) => (
            <StructuredListRow key={key}>
              <StructuredListCell noWrap>{label}</StructuredListCell>
              <StructuredListCell>{quotation[key] || '—'}</StructuredListCell>
            </StructuredListRow>
          ))}
          {quotation.document_url && (
            <StructuredListRow>
              <StructuredListCell noWrap>Source Document</StructuredListCell>
              <StructuredListCell>
                <Link href={quotation.document_url} target="_blank" rel="noreferrer">
                  View Document
                </Link>
              </StructuredListCell>
            </StructuredListRow>
          )}
          <StructuredListRow>
            <StructuredListCell noWrap>Source</StructuredListCell>
            <StructuredListCell>
              {quotation.document_url ? (
                <Tag type="purple" size="sm">WXO Agent</Tag>
              ) : (
                <Tag type="blue" size="sm">Manual Entry</Tag>
              )}
            </StructuredListCell>
          </StructuredListRow>
        </StructuredListBody>
      </StructuredListWrapper>
    </Modal>
  )
}
