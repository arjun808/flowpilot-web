import { Link, useParams } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Sparkles } from 'lucide-react'
import { AppShell } from '../../components/AppShell'
import { Badge, Card, Score, State, Title } from '../../components/UI'
import { busy, useAccess, useActivity, useSites } from '../../hooks/workspace'
import { date, notify } from '../../lib/ui'
import { ReportView } from './Report'
import { Retry } from '../websites/Websites'
import { generate } from '../../api/workspace'
import { getApiErrorMessage, isHttpStatus } from '../../api/errors'
import type { Audit } from '../../types/workspace'
function AI({ audit }: { audit: Audit }) {
  const { sub, allowed } = useAccess(),
    client = useQueryClient()
  const mutation = useMutation({
    mutationFn: () => generate(audit._id),
    onSuccess: (result) => {
      client.setQueryData<Audit[]>(['workspace', 'audits', audit._id], (old) =>
        old?.map((a) => ({
          ...a,
          aiRecommendations: result,
          aiStatus: 'completed' as const,
        })),
      )
      notify('Recommendations ready')
    },
    onError: (e) => {
      if (isHttpStatus(e, 403)) void sub.refetch()
    },
  })
  const advice = audit.aiRecommendations
  return (
    <Card>
      <h2 className="actions">
        <Sparkles size={18} />
        AI recommendations
      </h2>
      <State query={sub} />
      {sub.isSuccess &&
        (!allowed ? (
          <p>
            Available on Pro and Business.{' '}
            <Link to="/billing">Upgrade plan →</Link>
          </p>
        ) : advice ? (
          <>
            <p>{advice.summary}</p>
            {Array.from(
              new Set(advice.recommendations.map((r) => r.category)),
            ).map((category) => (
              <div key={category}>
                <h3 className="capitalize">{category}</h3>
                {['high', 'medium', 'low'].flatMap((priority) =>
                  advice.recommendations
                    .filter(
                      (r) => r.category === category && r.priority === priority,
                    )
                    .map((r, i) => (
                      <article key={priority + i}>
                        <Badge value={priority} />
                        <h4>{r.issue}</h4>
                        <p>Evidence · {r.evidence}</p>
                        <p>Fix · {r.suggestion}</p>
                      </article>
                    )),
                )}
              </div>
            ))}
          </>
        ) : (
          <>
            {audit.aiStatus === 'pending' && (
              <p role="status">
                Generating recommendations in the background. This report
                refreshes automatically for up to three minutes. You can return
                later or refresh manually.
              </p>
            )}
            {audit.aiStatus === 'failed' && (
              <p>
                Automatic generation failed. Your report is saved. You can retry
                below.
              </p>
            )}
            {mutation.error && (
              <p role="alert">
                {isHttpStatus(mutation.error, 409)
                  ? 'Generation is already in progress. Refresh the report shortly.'
                  : getApiErrorMessage(mutation.error)}
              </p>
            )}
            <button
              className="small"
              disabled={
                mutation.isPending ||
                !audit.report ||
                audit.aiStatus === 'pending'
              }
              onClick={() => mutation.mutate()}
            >
              {mutation.isPending || audit.aiStatus === 'pending'
                ? 'Generating…'
                : audit.aiStatus === 'failed'
                  ? 'Retry recommendations'
                  : 'Generate recommendations'}
            </button>
          </>
        ))}
    </Card>
  )
}
function Detail({ id }: { id: string }) {
  const query = useActivity(id),
    sites = useSites()
  const a = query.data?.[0],
    site = sites.data?.find((s) => s._id === a?.websiteId)
  return (
    <AppShell>
      {site ? (
        <Link to={'/websites/' + site._id}>← {site.name}</Link>
      ) : (
        <Link to="/audits">← Audit history</Link>
      )}
      <Title
        name={site?.name ?? a?.report?.websiteUrl ?? 'Audit report'}
        hint={'Scheduled ' + date(a?.scheduledAt)}
      >
        <button
          className="small"
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          Refresh report
        </button>
      </Title>
      <div className="grid gap-5">
        <State query={query} />
        <State query={sites} />
        {a && (
          <>
            <Card>
              <div className="actions">
                <Score value={a.score} />
                <div>
                  <Badge value={a.status} />
                  {a.report?.websiteUrl && (
                    <p>Audited URL · {a.report.websiteUrl}</p>
                  )}
                  {busy(a) ? (
                    <p>
                      Checking progress every 10 seconds for up to three
                      minutes. Refresh later if needed.
                    </p>
                  ) : (
                    <p>Finished {date(a.completedAt)}</p>
                  )}
                </div>
              </div>
              {a.status === 'failed' && (
                <>
                  <p>
                    {a.error ||
                      'Audit failed. Check website availability and crawl permissions.'}
                  </p>
                  {site && <Retry site={site} />}
                </>
              )}
            </Card>
            {a.status === 'completed' && (
              <>
                {a.report ? (
                  <ReportView report={a.report} />
                ) : (
                  <Card>Report unavailable.</Card>
                )}
                <AI audit={a} />
              </>
            )}
          </>
        )}
      </div>
    </AppShell>
  )
}
export function Details() {
  const { auditId = '' } = useParams()
  return <Detail key={auditId} id={auditId} />
}
