<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import AppBrand from './AppBrand.vue'
import AppIcon from './AppIcon.vue'
import NotificationPanel from './NotificationPanel.vue'
import useUser from '../composables/useUser'
import useNotifications from '../composables/useNotifications'
import type { AppNotification } from '../core/models/Notification'

const route = useRoute()
const router = useRouter()
const { user, logout } = useUser()
const {
  items: notificationItems,
  unread: notificationUnread,
  loading: notificationsLoading,
  load: loadNotifications,
  markRead,
  markAllRead,
  reset: resetNotifications,
} = useNotifications()

const isStaff = computed(() => user.value.role === 'moderator' || user.value.role === 'admin')
const isAdmin = computed(() => user.value.role === 'admin')

const panelOpen = ref(false)
const notificationRoot = ref<HTMLElement | null>(null)
let pollTimer: ReturnType<typeof setInterval> | null = null

const toggleNotifications = () => {
  panelOpen.value = !panelOpen.value
  if (panelOpen.value) void loadNotifications()
}

const openNotification = (item: AppNotification) => {
  panelOpen.value = false
  if (item.issueId) router.push({ path: '/map', query: { issue: String(item.issueId) } })
}

const onDocumentPointer = (event: PointerEvent) => {
  if (!panelOpen.value) return
  if (!notificationRoot.value?.contains(event.target as Node)) panelOpen.value = false
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') panelOpen.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointer)
  document.addEventListener('keydown', onKeydown)
  if (!user.value.isGuest) void loadNotifications()
  pollTimer = setInterval(() => {
    if (!user.value.isGuest) void loadNotifications()
  }, 60000)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointer)
  document.removeEventListener('keydown', onKeydown)
  if (pollTimer) clearInterval(pollTimer)
})

watch(
  () => user.value.id,
  () => {
    if (user.value.isGuest) {
      resetNotifications()
      panelOpen.value = false
    } else {
      void loadNotifications()
    }
  },
)

const onLogout = () => {
  logout()
  router.push('/')
}
</script>

<template>
  <header class="header">
    <AppBrand />

    <nav class="nav">
      <RouterLink
        class="nav__link"
        :class="{ 'nav__link--active': route.path === '/map' }"
        to="/map"
      >
        Карта обращений
      </RouterLink>
      <RouterLink
        class="nav__link"
        :class="{ 'nav__link--active': route.path === '/announcements' }"
        to="/announcements"
      >
        Объявления
      </RouterLink>
      <RouterLink
        v-if="isStaff"
        class="nav__link"
        :class="{ 'nav__link--active': route.path === '/moderation' }"
        to="/moderation"
      >
        Модерация
      </RouterLink>
      <RouterLink
        v-if="isAdmin"
        class="nav__link"
        :class="{ 'nav__link--active': route.path === '/admin' }"
        to="/admin"
      >
        Админ-панель
      </RouterLink>
    </nav>

    <div class="header-actions">
      <div v-if="!user.isGuest" ref="notificationRoot" class="notifications">
        <button
          class="icon-btn"
          :class="{ 'icon-btn--on': panelOpen }"
          title="Уведомления"
          @click="toggleNotifications"
        >
          <AppIcon name="bell" />
          <span v-if="notificationUnread" class="icon-btn__badge">
            {{ notificationUnread > 9 ? '9+' : notificationUnread }}
          </span>
        </button>

        <NotificationPanel
          v-if="panelOpen"
          :items="notificationItems"
          :unread="notificationUnread"
          :loading="notificationsLoading"
          @read="markRead"
          @read-all="markAllRead"
          @open="openNotification"
        />
      </div>

      <RouterLink v-if="user.isGuest" class="btn btn--outline btn--sm" to="/">Войти</RouterLink>

      <template v-else>
        <span class="header-user">{{ user.nickname }}</span>
        <RouterLink
          class="avatar"
          :class="{ 'avatar--on': route.path === '/profile' }"
          to="/profile"
          title="Профиль"
        >
          <img v-if="user.avatar" class="avatar__img" :src="user.avatar" alt="" />
          <AppIcon v-else name="user" />
        </RouterLink>
        <button class="icon-btn" title="Выйти" @click="onLogout">
          <AppIcon name="logout" />
        </button>
      </template>
    </div>
  </header>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 58px;
  padding: 0 24px;
  background: var(--bg);
  border-bottom: 1px solid var(--border);
  z-index: 20;
}

.nav {
  display: flex;
  gap: 4px;
  height: 100%;
  align-items: center;
}

.nav__link {
  padding: 7px 13px;
  border-radius: var(--radius-sm);
  font-size: 13.5px;
  color: var(--text-muted);
  text-decoration: none;
  transition:
    color 0.12s,
    background 0.12s;
}

.nav__link:hover {
  color: var(--text);
  background: var(--surface);
}

.nav__link--active {
  color: var(--text);
  background: var(--surface-2);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.icon-btn {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  display: grid;
  place-items: center;
  color: var(--text-muted);
  transition:
    color 0.12s,
    background 0.12s;
  position: relative;
}

.icon-btn:hover {
  color: var(--text);
  background: var(--surface);
}

.icon-btn--on {
  color: var(--text);
  background: var(--surface);
}

.icon-btn__badge {
  position: absolute;
  top: 1px;
  right: 1px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  background: var(--accent);
  color: #1a1206;
  font-size: 9.5px;
  font-weight: 700;
  border: 1.5px solid var(--bg);
}

.notifications {
  position: relative;
}

.header-user {
  font-size: 13.5px;
  color: var(--text-dim);
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: var(--text-muted);
  background: var(--surface-3);
  border: 1.5px solid var(--border);
  overflow: hidden;
  transition:
    color 0.12s,
    border-color 0.12s;
}

.avatar:hover {
  color: var(--accent);
  border-color: var(--border-strong);
}

.avatar--on {
  color: var(--accent);
  border-color: var(--accent);
}

.avatar__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

@media (max-width: 900px) {
  .nav {
    display: none;
  }
}
</style>
