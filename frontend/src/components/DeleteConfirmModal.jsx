import { Modal, InlineNotification } from '@carbon/react'
import { TrashCan } from '@carbon/icons-react'

export default function DeleteConfirmModal({ open, onClose, onConfirm, quotation, error }) {
  if (!quotation) return null

  return (
    <Modal
      open={open}
      danger
      modalHeading="Delete Quotation"
      primaryButtonText="Delete"
      secondaryButtonText="Cancel"
      onRequestSubmit={onConfirm}
      onRequestClose={onClose}
      onSecondarySubmit={onClose}
      size="sm"
    >
      {error && (
        <InlineNotification
          kind="error"
          title="Error"
          subtitle={error}
          lowContrast
          style={{ marginBottom: '1rem' }}
        />
      )}
      <p>
        Are you sure you want to delete quotation{' '}
        <strong>{quotation.quotation_number}</strong>?
        This action cannot be undone.
      </p>
    </Modal>
  )
}
