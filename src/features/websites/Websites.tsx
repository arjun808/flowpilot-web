import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import {
  Plus,
  Pencil,
  Globe,
  Trash2,
  Play,
  Pause,
  ScanLine,
} from 'lucide-react'
import { AppShell } from '../../components/AppShell'
import { Badge, Card, Dialog, State, Title } from '../../components/UI'
import { date, notify } from '../../lib/ui'
import { busy, useActivity, useClock, useSites } from '../../hooks/workspace'
import { change } from '../../api/workspace'
import { getApiErrorMessage, isHttpStatus } from '../../api/errors'
import type { Action, Site } from '../../types/workspace'
const schema = z.object({
  name: z.string().trim().min(2).max(100),
  url: z
    .string()
    .trim()
    .max(2048)
    .refine((v) => {
      try {
        const u = new URL(v)
        return /^https?:\/\//i.test(v) && !u.port && !u.username && !u.password
      } catch {
        return false
      }
    }, 'Enter an HTTP or HTTPS URL without credentials or a custom port.'),
})
const labels = {
  add: 'Add website',
  edit: 'Edit website',
  delete: 'Delete website',
  pause: 'Pause monitoring',
  resume: 'Resume monitoring',
  audit: 'Run audit',
}
export function Controls({
  site,
  blocked = false,
  auditing = false,
  retry = false,
}: {
  site?: Site
  blocked?: boolean
  auditing?: boolean
  retry?: boolean
}) {
  const [mode, set] = useState<Action['kind']>()
  const client = useQueryClient(),
    navigate = useNavigate()
  const {
    register,
    handleSubmit,
    formState: { errors, dirtyFields, isDirty },
    reset,
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const mutation = useMutation({
    mutationFn: change,
    onSuccess: (id, a) => {
      void client.invalidateQueries({ queryKey: ['workspace'] })
      notify(
        {
          add: 'Website added',
          edit: 'Website updated',
          pause: 'Monitoring paused',
          resume: 'Monitoring resumed',
          delete: 'Website deleted',
          audit: 'Audit queued',
        }[a.kind],
      )
      set(undefined)
      reset()
      mutation.reset()
      if (id) navigate('/audits/' + id)
    },
    onError: () => {
      void client.invalidateQueries({ queryKey: ['workspace'] })
    },
  })
  const locked = mutation.isPending
  const editing = mode === 'edit'
  const showForm = editing || mode === 'add'
  const submit = handleSubmit((input) => {
    if (locked) return
    if (mode === 'add') mutation.mutate({ ...input, kind: 'add' })
    if (editing && site && isDirty) {
      const changes = {
        ...(dirtyFields.name ? { name: input.name } : {}),
        ...(dirtyFields.url ? { url: input.url } : {}),
      }
      mutation.mutate({ kind: 'edit', site, changes })
    }
  })
  function close() {
    if (!locked) {
      set(undefined)
      reset()
      mutation.reset()
    }
  }
  const pause = site?.status === 'paused'
  return (
    <div className="actions">
      {!site ? (
        <button className="fp-btn fp-btn--primary" onClick={() => set('add')}>
          <Plus size={17} />
          Add website
        </button>
      ) : (
        <>
          <button
            className="small"
            disabled={pause || blocked}
            onClick={() => set('audit')}
          >
            <ScanLine size={16} />
            {retry ? 'Retry audit' : 'Run audit'}
          </button>
          {!retry && (
            <>
              <button
                className="small"
                aria-label={'Edit ' + site.name}
                onClick={() => {
                  reset({ name: site.name, url: site.url })
                  mutation.reset()
                  set('edit')
                }}
              >
                <Pencil size={15} />
                Edit
              </button>
              <button
                className="small"
                onClick={() => set(pause ? 'resume' : 'pause')}
              >
                {pause ? <Play size={15} /> : <Pause size={15} />}
                {pause ? 'Resume' : 'Pause'}
              </button>
              <button
                className="icon danger"
                aria-label={'Delete ' + site.name}
                onClick={() => set('delete')}
              >
                <Trash2 size={16} />
              </button>
            </>
          )}
        </>
      )}
      {mode && (
        <Dialog title={labels[mode]} locked={locked} close={close}>
          <form
            noValidate
            onSubmit={showForm ? submit : (e) => e.preventDefault()}
          >
            {showForm ? (
              <>
                <label>
                  Website name
                  <input
                    readOnly={locked}
                    placeholder="My store"
                    {...register('name')}
                  />
                </label>
                <span role="alert">{errors.name?.message}</span>
                <label>
                  Website URL
                  <input
                    type="url"
                    readOnly={locked || (editing && auditing)}
                    placeholder="https://example.com"
                    {...register('url')}
                  />
                </label>
                <span role="alert">{errors.url?.message}</span>
                {editing && auditing && (
                  <p>
                    URL editing is available after the current audit finishes.
                  </p>
                )}
                {editing && (
                  <p>
                    Existing reports and the next audit date stay unchanged.
                  </p>
                )}
                <p>
                  Monitoring starts at the site origin. Paths and query strings
                  are removed.
                </p>
              </>
            ) : (
              <p>
                <strong>{site?.name}</strong> ·{' '}
                {mode === 'delete'
                  ? 'This removes monitoring permanently. Previous reports remain available.'
                  : mode === 'pause'
                    ? 'Scheduled audits will stop.'
                    : mode === 'resume'
                      ? 'This uses one active website slot.'
                      : 'This starts a new audit interval for this website.'}
              </p>
            )}
            {mutation.error && (
              <p role="alert">
                {isHttpStatus(mutation.error, 409) &&
                showForm &&
                getApiErrorMessage(mutation.error).includes('unique')
                  ? 'This website is already registered.'
                  : getApiErrorMessage(mutation.error)}
              </p>
            )}
            <div className="actions">
              <button
                disabled={locked}
                type="button"
                className="small"
                onClick={close}
              >
                Cancel
              </button>
              <button
                className="fp-btn fp-btn--primary"
                disabled={
                  locked ||
                  (editing && (!isDirty || (auditing && !!dirtyFields.url)))
                }
                type={showForm ? 'submit' : 'button'}
                onClick={() => {
                  if (site && mode !== 'add' && mode !== 'edit')
                    mutation.mutate({ site, kind: mode })
                }}
              >
                {locked
                  ? 'Please wait…'
                  : editing
                    ? 'Save changes'
                    : labels[mode]}
              </button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}
export function AddSite() {
  return <Controls />
}
export function Retry({ site }: { site: Site }) {
  const now = useClock()
  return site.status === 'active' && Date.parse(site.nextAuditAt) <= now ? (
    <Controls site={site} retry />
  ) : (
    <p>
      {site.status === 'paused'
        ? 'Monitoring paused'
        : 'Next eligible ' + date(site.nextAuditAt)}
    </p>
  )
}
export function Websites() {
  const sites = useSites(),
    activity = useActivity(),
    now = useClock()
  return (
    <AppShell>
      <Title name="Websites" hint="Manage monitoring and scheduled audits.">
        <AddSite />
      </Title>
      <State query={sites} />
      <State query={activity} />
      <div className="grid gap-4">
        {sites.data?.length === 0 && (
          <Card>Add your first website to start monitoring.</Card>
        )}
        {sites.data?.map((site) => {
          const active = activity.data?.find(
            (a) => a.websiteId === site._id && busy(a),
          )
          const due =
            Date.parse(site.nextAuditAt) <= Math.max(now, sites.dataUpdatedAt)
          return (
            <Card key={site._id}>
              <div className="line">
                <div className="actions">
                  <Globe size={20} />
                  <h2>
                    <Link
                      style={{ fontSize: 'inherit' }}
                      to={'/websites/' + site._id}
                    >
                      {site.name}
                    </Link>
                  </h2>
                  <Badge value={site.status} />
                </div>
                <Controls
                  site={site}
                  auditing={!!active}
                  blocked={!due || !!active || activity.isPending}
                />
              </div>
              <Link to={'/websites/' + site._id}>View website history →</Link>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  Website<strong>{site.url}</strong>
                </div>
                <div>
                  Last audit<strong>{date(site.lastAuditAt)}</strong>
                </div>
                <div>
                  Next audit
                  <strong>
                    {site.status === 'paused'
                      ? 'Paused'
                      : active
                        ? 'Audit ' + active.status
                        : due
                          ? 'Due now'
                          : date(site.nextAuditAt)}
                  </strong>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </AppShell>
  )
}
