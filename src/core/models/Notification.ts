export type NotificationType =
  | 'published'
  | 'rejected'
  | 'revision'
  | 'resolved'
  | 'status'
  | 'comment'
  | 'vote'

export interface NotificationActor {
  id: number
  nickname: string | null
  avatar: string | null
}

export interface AppNotification {
  id: number
  issueId: number | null
  type: NotificationType
  message: string
  isRead: boolean
  createdAt: string
  actor: NotificationActor | null
}

export interface NotificationsResponse {
  items: AppNotification[]
  unread: number
}
