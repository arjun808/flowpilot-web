import { getApiErrorMessage } from '../../api/errors'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AppShell } from '../../components/AppShell'
import {
  Badge,
  Dialog,
  Card,
  Pager,
  State,
  Table,
  Title,
} from '../../components/UI'
import { date, notify } from '../../lib/ui'
import { read, setAccountDisabled } from '../../api/workspace'
import type { Audit } from '../../types/workspace'
type Group = { _id: string; count: number }
interface Stats {
  users: number
  activeWebsites: number
  subscriptions: Group[]
  audits: Group[]
  recentFailures: Audit[]
}
type Row =
  | {
      _id: string
      name: string
      email: string
      role: string
      disabledAt?: string | null
      createdAt: string
    }
  | {
      _id: string
      userId: string
      plan: string
      status: string
      currentPeriodEnd: string | null
    }
  | (Audit & { userId: string })
const columns = {
  users: ['Name', 'Email', 'Role', 'Registered', 'Status', 'Action'],
  subscriptions: ['User ID', 'Plan', 'Status', 'Period end'],
  audits: ['Website ID', 'User ID', 'Scheduled', 'Status', 'Score', 'Finished'],
}
export function AdminPage() {
  const [tab, choose] = useState<keyof typeof columns>('users'),
    [page, set] = useState(1)

  const client = useQueryClient()
  const [target, select] = useState<Extract<Row, { role: string }>>()
  const change = useMutation({
    mutationFn: setAccountDisabled,
    onSuccess: async (_, input) => {
      await client.invalidateQueries({ queryKey: ['admin', 'users'] })
      select(undefined)
      notify(input.disabled ? 'Account disabled' : 'Account enabled')
    },
  })
  const action = target?.disabledAt ? 'Enable' : 'Disable'
  const stats = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: ({ signal }) => read<Stats>('/admin/stats', signal),
    staleTime: 0,
  })
  const list = useQuery({
    queryKey: ['admin', tab, page],
    queryFn: ({ signal }) =>
      read<{ items: Row[]; total: number }>(
        '/admin/' + tab + '?limit=10&page=' + page,
        signal,
      ),
    staleTime: 0,
  })
  const data = stats.data
  return (
    <AppShell>
      <Title name="Admin" hint="Account activity across FlowPilot." />
      <div className="grid gap-5">
        <State query={stats} />
        {data && (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <h2>Accounts</h2>
                <p>{data.users} users</p>
                <p>{data.activeWebsites} active websites</p>
              </Card>
              {(['subscriptions', 'audits'] as const).map((group) => (
                <Card key={group}>
                  <h2 className="capitalize">{group}</h2>
                  {data[group].length
                    ? data[group].map((g) => (
                        <div key={g._id} className="line">
                          <Badge value={g._id} />
                          {g.count}
                        </div>
                      ))
                    : 'No records'}
                </Card>
              ))}
            </div>
            <Card>
              <h2>Latest failures · 24 hours</h2>
              {data.recentFailures.length
                ? data.recentFailures.map((a) => (
                    <div key={a._id} className="line">
                      Audit {a._id}
                      <span>{date(a.completedAt)}</span>
                    </div>
                  ))
                : 'No recent failures'}
            </Card>
          </>
        )}
        <Card>
          <div className="actions">
            {(['users', 'subscriptions', 'audits'] as const).map((t) => (
              <button
                className="small capitalize"
                aria-pressed={t === tab}
                key={t}
                onClick={() => {
                  choose(t)
                  set(1)
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <State query={list} />
          {list.data && (
            <>
              {list.data.items.length ? (
                <Table columns={columns[tab]}>
                  {list.data.items.map((r) => (
                    <tr key={r._id}>
                      {'role' in r ? (
                        <>
                          <td>{r.name}</td>
                          <td>{r.email}</td>
                          <td>
                            <Badge value={r.role} />
                          </td>
                          <td>{date(r.createdAt)}</td>
                          <td>
                            <Badge
                              value={r.disabledAt ? 'disabled' : 'active'}
                            />
                          </td>
                          <td>
                            {r.role === 'user' ? (
                              <button
                                className="small"
                                disabled={change.isPending}
                                aria-label={
                                  (r.disabledAt ? 'Enable ' : 'Disable ') +
                                  r.email
                                }
                                onClick={() => {
                                  change.reset()
                                  select(r)
                                }}
                              >
                                {r.disabledAt ? 'Enable' : 'Disable'}
                              </button>
                            ) : (
                              'Protected'
                            )}
                          </td>
                        </>
                      ) : 'plan' in r ? (
                        <>
                          <td>{r.userId}</td>
                          <td>{r.plan}</td>
                          <td>
                            <Badge value={r.status} />
                          </td>
                          <td>{date(r.currentPeriodEnd)}</td>
                        </>
                      ) : (
                        <>
                          <td>{r.websiteId}</td>
                          <td>{r.userId}</td>
                          <td>{date(r.scheduledAt)}</td>
                          <td>
                            <Badge value={r.status} />
                          </td>
                          <td>{r.score ?? '—'}</td>
                          <td>{date(r.completedAt)}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </Table>
              ) : (
                'No results'
              )}
              <Pager
                page={page}
                total={Math.ceil(list.data.total / 10)}
                set={set}
              />
            </>
          )}
        </Card>
      </div>
      {target && (
        <Dialog
          title={action + ' account?'}
          close={() => select(undefined)}
          locked={change.isPending}
        >
          <div className="account-dialog">
            <strong>{target.email}</strong>
            <p>
              {target.disabledAt
                ? 'This user can sign in again. Monitoring resumes for active websites. Previously paused websites stay paused.'
                : 'This signs the user out on all devices, invalidates password reset links and stops new audits. Pending audits will be marked failed. Subscription dates and saved reports are unchanged.'}
            </p>
            {change.error && (
              <p role="alert">{getApiErrorMessage(change.error)}</p>
            )}
            <div className="actions">
              <button
                className="small"
                disabled={change.isPending}
                onClick={() => select(undefined)}
              >
                Cancel
              </button>
              <button
                className={
                  'fp-btn ' +
                  (target.disabledAt ? 'fp-btn--primary' : 'disable-account')
                }
                disabled={change.isPending}
                onClick={() =>
                  change.mutate({
                    id: target._id,
                    disabled: !target.disabledAt,
                  })
                }
              >
                {change.isPending ? 'Saving…' : action + ' account'}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </AppShell>
  )
}
