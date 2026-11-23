import { request } from './api'
import type { NotificationsResponse } from '../models/Notification'

export function fetchNotifications(): Promise<NotificationsResponse> {
  return request<NotificationsResponse>('/notifications')
}

export function markNotificationRead(id: number): Promise<{ unread: number }> {
  return request<{ unread: number }>(`/notifications/${id}/read`, { method: 'POST' })
}

export function markAllNotificationsRead(): Promise<{ unread: number }> {
  return request<{ unread: number }>('/notifications/read-all', { method: 'POST' })
}
