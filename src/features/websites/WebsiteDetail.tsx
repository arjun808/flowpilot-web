import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppShell } from '../../components/AppShell'
import { Card, Badge, Pager, Title, State, Score } from '../../components/UI'
import { busy, useActivity, useClock, useSites } from '../../hooks/workspace'
import { date } from '../../lib/ui'
import { AuditTable } from '../audits/History'
import { Controls } from './Websites'
import type { Site } from '../../types/workspace'

function Monitoring({ site }: { site: Site }) {
  const activity = useActivity(undefined, site._id)
  const [page, set] = useState(1)
  const now = useClock()
  const rows = activity.data ?? []
  const active = rows.some(busy)
  const due = Date.parse(site.nextAuditAt) <= now
  const latest = rows.find((a) => a.status === 'completed')
  const pages = Math.ceil(rows.length / 10)
  const current = Math.min(page, pages || 1)
  return (
    <>
      <Title name={site.name} hint={site.url}>
        <Controls
          site={site}
          auditing={active}
          blocked={active || !due || activity.isPending}
        />
      </Title>
      <div className="grid gap-5">
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <div className="line">
              <h2>Monitoring</h2>
              <Badge value={site.status} />
            </div>
            <div className="line">
              Last audit<strong>{date(site.lastAuditAt)}</strong>
            </div>
            <div className="line">
              Next audit
              <strong>
                {site.status === 'paused'
                  ? 'Paused'
                  : due
                    ? 'Due now'
                    : date(site.nextAuditAt)}
              </strong>
            </div>
          </Card>
          <Card>
            <h2>Latest completed audit</h2>
            {activity.isSuccess &&
              (latest ? (
                <div className="actions">
                  <Score value={latest.score} />
                  <div>
                    <strong>{date(latest.completedAt)}</strong>
                    <Link to={'/audits/' + latest._id}>
                      View report and AI recommendations →
                    </Link>
                  </div>
                </div>
              ) : (
                <p>No completed audits yet.</p>
              ))}
          </Card>
        </div>
        <Card>
          <div className="line">
            <h2>Run history</h2>
            <button
              className="small"
              disabled={activity.isFetching}
              onClick={() => activity.refetch()}
            >
              Refresh
            </button>
          </div>
          <p>
            Up to 50 recent runs for this website. Open a report to see the URL
            audited at that time.
          </p>
          <State query={activity} />
          {activity.data && (
            <AuditTable
              rows={rows.slice((current - 1) * 10, current * 10)}
              sites={[site]}
            />
          )}
          <Pager page={current} total={pages} set={set} />
        </Card>
      </div>
    </>
  )
}
export default function WebsiteDetail() {
  const { websiteId } = useParams()
  const sites = useSites()
  const site = sites.data?.find((s) => s._id === websiteId)
  return (
    <AppShell>
      <Link to="/websites">← Websites</Link>
      <State query={sites} />
      {site ? (
        <Monitoring key={site._id} site={site} />
      ) : (
        sites.isSuccess && (
          <Card>
            Website unavailable.{' '}
            <Link to="/audits">View saved audit history</Link>
          </Card>
        )
      )}
    </AppShell>
  )
}
