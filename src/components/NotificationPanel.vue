<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import { formatRelative } from '../core/utils/format'
import type { AppNotification, NotificationType } from '../core/models/Notification'

defineProps<{
  items: AppNotification[]
  unread: number
  loading: boolean
}>()

const emit = defineEmits<{
  close: []
  read: [item: AppNotification]
  'read-all': []
  open: [item: AppNotification]
}>()

const META: Record<NotificationType, { icon: string; color: string }> = {
  published: { icon: 'check', color: '#4caf7d' },
  rejected: { icon: 'warning', color: '#e07b6a' },
  revision: { icon: 'refresh', color: '#b58ce0' },
  resolved: { icon: 'check', color: '#5b9cf5' },
  status: { icon: 'refresh', color: '#a2a09c' },
  comment: { icon: 'message', color: '#e5a54b' },
  vote: { icon: 'vote', color: '#e5a54b' },
}

const meta = (type: NotificationType) => META[type] ?? META.status

const onOpen = (item: AppNotification) => {
  emit('read', item)
  emit('open', item)
}
</script>

<template>
  <section class="panel" role="dialog" aria-label="Уведомления">
    <header class="panel__head">
      <div class="panel__title">
        <span>Уведомления</span>
        <span v-if="unread" class="panel__badge">{{ unread }}</span>
      </div>
      <button
        class="panel__action"
        :disabled="!unread"
        @click.stop="emit('read-all')"
      >
        Прочитать все
      </button>
    </header>

    <div class="panel__list">
      <p v-if="loading && !items.length" class="panel__empty">Загрузка…</p>
      <p v-else-if="!items.length" class="panel__empty">
        <AppIcon name="bell" :size="22" />
        <span>Пока нет уведомлений</span>
      </p>

      <template v-else>
        <button
          v-for="item in items"
          :key="item.id"
          class="item"
          :class="{ 'item--unread': !item.isRead }"
          @click="onOpen(item)"
        >
          <span
            class="item__icon"
            :style="{ color: meta(item.type).color, background: `${meta(item.type).color}1f` }"
          >
            <AppIcon :name="meta(item.type).icon" :size="13" />
          </span>

          <span class="item__body">
            <span class="item__message">{{ item.message }}</span>
            <span class="item__date">{{ formatRelative(item.createdAt) }}</span>
          </span>

          <span v-if="!item.isRead" class="item__dot"></span>
        </button>
      </template>
    </div>
  </section>
</template>

<style scoped>
.panel {
  position: absolute;
  top: calc(100% + 10px);
  right: 0;
  z-index: 60;
  display: flex;
  flex-direction: column;
  width: 360px;
  max-height: min(70vh, 520px);
  overflow: hidden;
  background: var(--surface-2);
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45);
}

.panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--border);
}

.panel__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text);
}

.panel__badge {
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  display: inline-grid;
  place-items: center;
  background: var(--accent);
  color: #1a1206;
  font-size: 10.5px;
  font-weight: 700;
}

.panel__action {
  font-size: 11.5px;
  color: var(--text-muted);
  transition: color 0.12s;
}

.panel__action:hover:not(:disabled) {
  color: var(--accent);
}

.panel__action:disabled {
  opacity: 0.45;
  cursor: default;
}

.panel__list {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}

.panel__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 34px 20px;
  color: var(--text-muted);
  font-size: 12.5px;
}

.item {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 12px 16px;
  text-align: left;
  border-bottom: 1px solid var(--border);
  transition: background 0.12s;
}

.item:last-child {
  border-bottom: none;
}

.item:hover {
  background: var(--surface-3);
}

.item--unread {
  background: rgba(229, 165, 75, 0.055);
}

.item--unread:hover {
  background: rgba(229, 165, 75, 0.09);
}

.item__icon {
  flex: 0 0 auto;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
}

.item__body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding-right: 10px;
}

.item__message {
  color: var(--text-dim);
  font-size: 12.5px;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.item--unread .item__message {
  color: var(--text);
}

.item__date {
  color: var(--text-muted);
  font-size: 11px;
}

.item__dot {
  position: absolute;
  top: 15px;
  right: 12px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}

@media (max-width: 420px) {
  .panel {
    position: fixed;
    top: 56px;
    right: 12px;
    left: 12px;
    width: auto;
  }
}
</style>
