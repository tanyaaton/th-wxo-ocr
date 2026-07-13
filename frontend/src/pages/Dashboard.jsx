import { useEffect, useState, useCallback } from 'react'
import {
  DataTable,
  Table,
  TableHead,
  TableRow,
  TableHeader,
  TableBody,
  TableCell,
  TableContainer,
  TableToolbar,
  TableToolbarContent,
  TableToolbarSearch,
  Pagination,
  Button,
  InlineNotification,
  SkeletonText,
  Tag,
  Tooltip,
} from '@carbon/react'
import { Add, View, TrashCan } from '@carbon/icons-react'
import { fetchQuotations, deleteQuotation } from '../api/quotations'
import QuotationDetailModal from '../components/QuotationDetailModal'
import DeleteConfirmModal from '../components/DeleteConfirmModal'
import AddQuotationModal from '../components/AddQuotationModal'
import './Dashboard.scss'

// ---------------------------------------------------------------------------
// Column definitions
// ---------------------------------------------------------------------------
const HEADERS = [
  { key: 'date', header: 'Date' },
  { key: 'quotation_number', header: 'Quotation #' },
  { key: 'project_scope', header: 'Project / Scope' },
  { key: 'grand_total', header: 'Grand Total' },
  { key: 'bill_to', header: 'Bill To' },
  { key: 'address', header: 'Address' },
  { key: 'source', header: 'Source' },
  { key: 'actions', header: 'Actions' },
]

export default function Dashboard() {
  const [quotations, setQuotations] = useState([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')

  // Pagination
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  // Modal state
  const [detailOpen, setDetailOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  const [selectedQuotation, setSelectedQuotation] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  // ---------------------------------------------------------------------------
  const loadQuotations = useCallback(async () => {
    setLoading(true)
    setFetchError('')
    try {
      const data = await fetchQuotations()
      setQuotations(data)
    } catch (err) {
      setFetchError(err.message || 'Failed to load quotations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadQuotations()
  }, [loadQuotations])

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------
  function handleViewClick(quotation) {
    setSelectedQuotation(quotation)
    setDetailOpen(true)
  }

  function handleDeleteClick(quotation) {
    setSelectedQuotation(quotation)
    setDeleteError('')
    setDeleteOpen(true)
  }

  async function handleDeleteConfirm() {
    try {
      await deleteQuotation(selectedQuotation.id)
      setDeleteOpen(false)
      setSelectedQuotation(null)
      loadQuotations()
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete quotation.')
    }
  }

  // ---------------------------------------------------------------------------
  // Build table rows — paginated slice of quotations
  // ---------------------------------------------------------------------------
  const pagedRows = quotations
    .slice((page - 1) * pageSize, page * pageSize)
    .map((q) => ({
      id: String(q.id),
      date: q.date,
      quotation_number: q.quotation_number,
      project_scope: q.project_scope,
      grand_total: q.grand_total,
      bill_to: q.bill_to,
      address: q.address,
      source: q.document_url ? 'agent' : 'manual',
      _raw: q,
    }))

  // ---------------------------------------------------------------------------
  return (
    <div className="dashboard">
      {/* Page title */}
      <div className="dashboard__heading">
        <h1 className="dashboard__title">Quotation Dashboard</h1>
        <p className="dashboard__subtitle">
          Manage and track all your quotations in one place
        </p>
      </div>

      {/* Fetch error */}
      {fetchError && (
        <InlineNotification
          kind="error"
          title="Error loading quotations"
          subtitle={fetchError}
          lowContrast
          style={{ marginBottom: '1rem' }}
        />
      )}

      {/* Main table */}
      <DataTable rows={pagedRows} headers={HEADERS} isSortable>
        {({
          rows,
          headers,
          getHeaderProps,
          getRowProps,
          getTableProps,
          getTableContainerProps,
          onInputChange,
        }) => (
          <TableContainer
            title="All Quotations"
            description="Click View to see full details, or Delete to remove a record."
            {...getTableContainerProps()}
          >
            <TableToolbar>
              <TableToolbarContent>
                <TableToolbarSearch
                  onChange={onInputChange}
                  placeholder="Search quotations…"
                  persistent
                />
                <Button
                  renderIcon={Add}
                  onClick={() => setAddOpen(true)}
                  size="md"
                >
                  Add Quotation
                </Button>
              </TableToolbarContent>
            </TableToolbar>

            <Table {...getTableProps()} size="lg" useZebraStyles>
              <TableHead>
                <TableRow>
                  {headers.map((header) => (
                    <TableHeader key={header.key} {...getHeaderProps({ header })}>
                      {header.header}
                    </TableHeader>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={HEADERS.length}>
                      <SkeletonText paragraph lines={5} />
                    </TableCell>
                  </TableRow>
                ) : rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={HEADERS.length}>
                      <p className="dashboard__empty">
                        No quotations yet. Click <strong>Add Quotation</strong> or
                        run the WatsonX Orchestrate agent to extract from a document.
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  rows.map((row) => {
                    const rawQuotation = row.cells.find((c) => c.id.endsWith(':_raw'))?.value
                      ?? quotations.find((q) => String(q.id) === row.id)
                    return (
                      <TableRow key={row.id} {...getRowProps({ row })}>
                        {row.cells
                          .filter((cell) => !cell.id.endsWith(':_raw'))
                          .map((cell) => {
                            if (cell.info.header === 'source') {
                              return (
                                <TableCell key={cell.id}>
                                  {cell.value === 'agent' ? (
                                    <Tag type="purple" size="sm">WXO Agent</Tag>
                                  ) : (
                                    <Tag type="blue" size="sm">Manual</Tag>
                                  )}
                                </TableCell>
                              )
                            }
                            if (cell.info.header === 'actions') {
                              return (
                                <TableCell key={cell.id} className="dashboard__actions-cell">
                                  <Tooltip align="top" label="View details">
                                    <Button
                                      kind="ghost"
                                      size="sm"
                                      renderIcon={View}
                                      iconDescription="View details"
                                      hasIconOnly
                                      onClick={() => handleViewClick(rawQuotation)}
                                    />
                                  </Tooltip>
                                  <Tooltip align="top" label="Delete">
                                    <Button
                                      kind="danger--ghost"
                                      size="sm"
                                      renderIcon={TrashCan}
                                      iconDescription="Delete"
                                      hasIconOnly
                                      onClick={() => handleDeleteClick(rawQuotation)}
                                    />
                                  </Tooltip>
                                </TableCell>
                              )
                            }
                            return (
                              <TableCell key={cell.id}>
                                {cell.value}
                              </TableCell>
                            )
                          })}
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>

            <Pagination
              totalItems={quotations.length}
              pageSize={pageSize}
              pageSizes={[10, 20, 50]}
              page={page}
              onChange={({ page: p, pageSize: ps }) => {
                setPage(p)
                setPageSize(ps)
              }}
            />
          </TableContainer>
        )}
      </DataTable>

      {/* Modals */}
      <QuotationDetailModal
        open={detailOpen}
        onClose={() => { setDetailOpen(false); setSelectedQuotation(null) }}
        quotation={selectedQuotation}
      />

      <DeleteConfirmModal
        open={deleteOpen}
        onClose={() => { setDeleteOpen(false); setSelectedQuotation(null) }}
        onConfirm={handleDeleteConfirm}
        quotation={selectedQuotation}
        error={deleteError}
      />

      <AddQuotationModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSuccess={loadQuotations}
      />
    </div>
  )
}
