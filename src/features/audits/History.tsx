import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { Badge, Card, State, Table, Title, Pager } from '../../components/UI'
import { useSites, useActivity } from '../../hooks/workspace'
import { date } from '../../lib/ui'
import type { Site, Audit } from '../../types/workspace'
export function AuditTable({ rows, sites }: { rows: Audit[]; sites: Site[] }) {
  return !rows.length ? (
    <p>No audits to display.</p>
  ) : (
    <Table
      columns={[
        'Website',
        'Scheduled',
        'Status',
        'Score',
        'Completed',
        'Report',
      ]}
    >
      {rows.map((a) => (
        <tr key={a._id}>
          <td>
            <strong>
              {sites.find((s) => s._id === a.websiteId)?.name ??
                'Site • ' + a.websiteId.slice(-6)}
            </strong>
          </td>
          <td>{date(a.scheduledAt)}</td>
          <td>
            <Badge value={a.status} />
          </td>
          <td>{a.score ?? '—'}</td>
          <td>{date(a.completedAt)}</td>
          <td>
            <Link to={'/audits/' + a._id}>View →</Link>
          </td>
        </tr>
      ))}
    </Table>
  )
}
export function History() {
  const sites = useSites(),
    audits = useActivity()
  const [status, filter] = useState(''),
    [site, select] = useState(''),
    [page, set] = useState(1)
  const list = audits.data ?? [],
    rows = list.filter(
      (a) =>
        (!status || a.status === status) && (!site || a.websiteId === site),
    )
  const total = Math.ceil(rows.length / 10),
    current = Math.min(page, total || 1)
  return (
    <AppShell>
      <Title
        name="Audit history"
        hint="Showing up to 50 recent audits. Active runs refresh for three minutes."
      >
        <button
          className="small"
          disabled={audits.isFetching}
          onClick={() => audits.refetch()}
        >
          Refresh
        </button>
      </Title>
      <Card>
        <div className="actions">
          <select
            aria-label="Website"
            value={site}
            onChange={(e) => {
              select(e.target.value)
              set(1)
            }}
          >
            <option value="">All websites</option>
            {Array.from(
              new Set([
                ...(sites.data ?? []).map((s) => s._id),
                ...list.map((a) => a.websiteId),
              ]),
            ).map((id) => (
              <option key={id} value={id}>
                {sites.data?.find((s) => s._id === id)?.name ??
                  'Site • ' + id.slice(-6)}
              </option>
            ))}
          </select>
          <select
            aria-label="Status"
            value={status}
            onChange={(e) => {
              filter(e.target.value)
              set(1)
            }}
          >
            <option value="">All statuses</option>
            {['pending', 'running', 'completed', 'failed'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <State query={sites} />
        <State query={audits} />
        {audits.data && (
          <AuditTable
            rows={rows.slice((current - 1) * 10, current * 10)}
            sites={sites.data ?? []}
          />
        )}
        <Pager page={current} total={total} set={set} />
      </Card>
    </AppShell>
  )
}
