import { Link } from 'react-router-dom'
import { Globe, ClipboardCheck, Clock3, CircleAlert } from 'lucide-react'
import { AppShell } from '../../components/AppShell'
import { Card, Score, State, Title } from '../../components/UI'
import { AddSite } from '../websites/Websites'
import { AuditTable } from '../audits/History'
import { useSites, useActivity } from '../../hooks/workspace'
import { useSubscriptionQuery } from '../billing/hooks/useBilling'
import { formatAuditInterval } from '../billing/services/formatters'
import { date } from '../../lib/ui'
export function DashboardPage() {
  const sites = useSites(),
    audits = useActivity(),
    sub = useSubscriptionQuery()
  const rows = audits.data,
    active = sites.data?.filter((s) => s.status === 'active').length
  const completed = rows
    ?.filter((a) => a.status === 'completed')
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  const latest = completed?.[0],
    limit = sub.data?.limits.websiteLimit
  return (
    <AppShell>
      <Title
        name="Overview"
        hint="Website monitoring and your latest 50 audits."
      >
        <AddSite />
      </Title>
      <div className="grid gap-5">
        <State query={sites} />
        <State query={audits} />
        <State query={sub} />
        <div className="metrics">
          {[
            {
              label: 'Websites',
              value: sites.data?.length,
              icon: Globe,
              hint:
                sites.data && active != null
                  ? active +
                    ' active · ' +
                    (sites.data.length - active) +
                    ' paused'
                  : '',
            },
            {
              label: 'Completed',
              value: completed?.length,
              icon: ClipboardCheck,
              hint: 'Finished audits',
            },
            {
              label: 'Pending',
              value: rows?.filter((a) => a.status === 'pending').length,
              icon: Clock3,
              hint: rows
                ? rows.filter((a) => a.status === 'running').length + ' running'
                : '',
            },
            {
              label: 'Failed',
              value: rows?.filter((a) => a.status === 'failed').length,
              icon: CircleAlert,
              hint: 'Audits to review',
            },
          ].map(({ label, value, icon: Icon, hint }) => (
            <Card key={label}>
              <div className="line">
                {label}
                <Icon size={19} />
              </div>
              <b>{value ?? '—'}</b>
              <span>{hint}</span>
            </Card>
          ))}
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <h2>Latest audit score</h2>
            <div className="actions">
              <Score value={latest?.score} />
              <div>
                {latest ? (
                  <>
                    <strong>
                      {sites.data?.find((s) => s._id === latest.websiteId)
                        ?.name ?? 'Completed audit'}
                    </strong>
                    <p>{date(latest.completedAt)}</p>
                    <Link to={'/audits/' + latest._id}>View report →</Link>
                  </>
                ) : rows ? (
                  'Your first completed audit will appear here.'
                ) : (
                  'Waiting for results'
                )}
              </div>
            </div>
          </Card>
          <Card>
            <div className="line">
              <h2>Website usage</h2>
              <Link to="/billing">Manage plan →</Link>
            </div>
            {sub.data && active != null && (
              <>
                <div className="line">
                  <strong className="capitalize">{sub.data.plan} plan</strong>
                  {active} / {limit ?? 'Unlimited'} active
                </div>
                {limit != null && (
                  <progress
                    value={active}
                    max={limit}
                    aria-label="Active website usage"
                  />
                )}
                <p>
                  {formatAuditInterval(sub.data.limits.auditIntervalMinutes)}
                </p>
              </>
            )}
          </Card>
        </div>
        <Card>
          <div className="line">
            <h2>Recent activity</h2>
            <Link to="/audits">All audits →</Link>
          </div>
          {rows && (
            <AuditTable rows={rows.slice(0, 5)} sites={sites.data ?? []} />
          )}
        </Card>
      </div>
    </AppShell>
  )
}
