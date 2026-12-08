import { request } from './api'
import type { Announcement, AnnouncementPayload, AnnouncementQuery } from '../models/Announcement'

function queryString(query: AnnouncementQuery): string {
  const params = new URLSearchParams()
  const search = query.search.trim()
  if (search) params.set('search', search)
  if (query.categoryId) params.set('categoryId', String(query.categoryId))
  if (query.includeInactive) params.set('includeInactive', '1')
  const value = params.toString()
  return value ? `?${value}` : ''
}

export function fetchAnnouncements(query: AnnouncementQuery): Promise<Announcement[]> {
  return request<Announcement[]>(`/announcements${queryString(query)}`)
}

export function fetchAnnouncement(id: number): Promise<Announcement> {
  return request<Announcement>(`/announcements/${id}`)
}

export function createAnnouncement(payload: AnnouncementPayload): Promise<Announcement> {
  return request<Announcement>('/announcements', { method: 'POST', body: payload })
}

export function updateAnnouncement(id: number, payload: AnnouncementPayload): Promise<Announcement> {
  return request<Announcement>(`/announcements/${id}`, { method: 'PATCH', body: payload })
}

export function setAnnouncementActive(id: number, active: boolean): Promise<Announcement> {
  return request<Announcement>(`/announcements/${id}/${active ? 'activate' : 'deactivate'}`, {
    method: 'POST',
  })
}

export function deleteAnnouncement(id: number): Promise<void> {
  return request<void>(`/announcements/${id}`, { method: 'DELETE' })
}
