import { ref } from 'vue'
import * as notificationService from '../core/data/notificationService'
import type { AppNotification } from '../core/models/Notification'

const items = ref<AppNotification[]>([])
const unread = ref(0)
const loading = ref(false)
let inFlight: Promise<void> | null = null

// Состояние уведомлений общее для шапки и панели
export default function useNotifications() {
  const load = async () => {
    if (inFlight) return inFlight
    loading.value = true
    inFlight = (async () => {
      try {
        const data = await notificationService.fetchNotifications()
        items.value = data.items
        unread.value = data.unread
      } finally {
        loading.value = false
        inFlight = null
      }
    })()
    return inFlight
  }

  const markRead = async (notification: AppNotification) => {
    if (notification.isRead) return
    notification.isRead = true
    unread.value = Math.max(unread.value - 1, 0)
    try {
      const data = await notificationService.markNotificationRead(notification.id)
      unread.value = data.unread
    } catch {
      await load()
    }
  }

  const markAllRead = async () => {
    if (!unread.value) return
    for (const item of items.value) item.isRead = true
    unread.value = 0
    try {
      await notificationService.markAllNotificationsRead()
    } catch {
      await load()
    }
  }

  const reset = () => {
    items.value = []
    unread.value = 0
    loading.value = false
    inFlight = null
  }

  return { items, unread, loading, load, markRead, markAllRead, reset }
}
