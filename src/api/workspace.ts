import { apiClient } from './client'
import type { ApiSuccessResponse } from './types'
import type { Action, Advice } from '../types/workspace'
export async function read<T>(url: string, signal?: AbortSignal) {
  return (await apiClient.get<ApiSuccessResponse<T>>(url, { signal })).data.data
}
export async function change(action: Action) {
  if (action.kind === 'add') {
    await apiClient.post(
      '/websites',
      { name: action.name, url: action.url },
      { timeout: 30000 },
    )
    return
  }
  const path = '/websites/' + action.site._id
  if (action.kind === 'edit') {
    await apiClient.patch(path, action.changes, { timeout: 30000 })
    return
  }
  if (action.kind === 'audit')
    return (
      await apiClient.post<ApiSuccessResponse<{ auditId: string }>>(
        path + '/audits',
      )
    ).data.data.auditId
  if (action.kind === 'delete') await apiClient.delete(path)
  else
    await apiClient.patch(path + '/status', {
      status: action.kind === 'pause' ? 'paused' : 'active',
    })
}
export async function generate(id: string) {
  return (
    await apiClient.post<ApiSuccessResponse<Advice>>(
      '/audits/' + id + '/recommendations',
      undefined,
      { timeout: 100000 },
    )
  ).data.data
}

export async function setAccountDisabled({
  id,
  disabled,
}: {
  id: string
  disabled: boolean
}) {
  await apiClient.patch('/admin/users/' + id + '/status', { disabled })
}
