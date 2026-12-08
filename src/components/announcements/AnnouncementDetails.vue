<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../AppIcon.vue'
import { contrastText } from '../../core/utils/color'
import { formatDateTime, formatPeriod } from '../../core/utils/format'
import type { Announcement } from '../../core/models/Announcement'

const props = defineProps<{
  announcement: Announcement
}>()

const emit = defineEmits<{
  close: []
  focus: [index: number]
}>()

const categoryStyle = computed(() => ({
  background: props.announcement.category.color,
  color: contrastText(props.announcement.category.color),
}))

const activePlace = ref<number | null>(null)

const focusPlace = (index: number) => {
  activePlace.value = index
  emit('focus', index)
}

const state = computed(() => {
  const now = Date.now()
  if (props.announcement.endsAt && new Date(props.announcement.endsAt).getTime() < now) {
    return { label: 'Завершено', tone: 'done' }
  }
  if (new Date(props.announcement.startsAt).getTime() > now) {
    return { label: 'Ожидается', tone: 'soon' }
  }
  return { label: 'Активно', tone: 'ok' }
})
</script>

<template>
  <section class="details">
    <header class="details__head">
      <div class="details__head-text">
        <span class="details__eyebrow">Объявление</span>
        <h2 class="details__title">{{ announcement.title }}</h2>
      </div>
      <button class="details__close" title="Закрыть" @click="emit('close')">
        <AppIcon name="close" :size="15" />
      </button>
    </header>

    <div class="details__body">
      <div class="tags">
        <span class="tag" :style="categoryStyle">
          <AppIcon :name="announcement.category.icon" :size="11" />
          {{ announcement.category.name }}
        </span>
        <span class="tag" :class="`tag--${state.tone}`">{{ state.label }}</span>
      </div>

      <div class="period">
        <AppIcon name="calendar" :size="14" />
        <span>{{ formatPeriod(announcement.startsAt, announcement.endsAt) }}</span>
      </div>

      <p class="description">{{ announcement.description }}</p>

      <div v-if="announcement.affectedAreas" class="info">
        <span class="info__key">Районы и дома</span>
        <span class="info__value">{{ announcement.affectedAreas }}</span>
      </div>

      <div v-if="announcement.locations.length" class="places">
        <span class="info__key">Места на карте</span>
        <button
          v-for="(location, index) in announcement.locations"
          :key="location.id"
          class="place"
          :class="{ 'place--active': activePlace === index }"
          @click="focusPlace(index)"
        >
          <span class="place__index" :style="{ background: announcement.category.color }">
            {{ index + 1 }}
          </span>
          <span class="place__address">{{ location.address }}</span>
          <AppIcon name="map-pin" :size="13" />
        </button>
      </div>

      <div class="meta">
        <span v-if="announcement.author?.nickname">
          Опубликовал {{ announcement.author.nickname }}
        </span>
        <span>{{ formatDateTime(announcement.createdAt) }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.details {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.45);
}

.details__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--border);
}

.details__head-text {
  min-width: 0;
}

.details__eyebrow {
  display: block;
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  margin-bottom: 3px;
}

.details__title {
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.3;
}

.details__close {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  color: var(--text-muted);
  flex-shrink: 0;
}

.details__close:hover {
  color: var(--text);
  background: var(--surface-2);
}

.details__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.6;
}

.tag--ok {
  background: color-mix(in srgb, #4caf7d 16%, transparent);
  color: #77c99a;
}

.tag--soon {
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  color: var(--accent);
}

.tag--done {
  background: var(--surface-3);
  color: var(--text-muted);
}

.period {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 11px;
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  border: 1px solid var(--border);
  color: var(--text-dim);
  font-size: 12.5px;
}

.period svg {
  color: var(--text-muted);
  flex-shrink: 0;
}

.description {
  font-size: 13px;
  color: var(--text-dim);
  white-space: pre-wrap;
  line-height: 1.55;
}

.info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 10px 11px;
  border-radius: var(--radius-sm);
  background: var(--surface-2);
  border: 1px solid var(--border);
}

.info__key {
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.info__value {
  font-size: 12.5px;
  color: var(--text-dim);
}

.places {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.places > .info__key {
  margin-bottom: 2px;
}

.place {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 9px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text-dim);
  text-align: left;
  transition:
    border-color 0.12s,
    background 0.12s;
}

.place:hover {
  border-color: var(--border-strong);
  background: var(--surface-3);
}

.place--active {
  border-color: color-mix(in srgb, var(--accent) 55%, var(--border));
  background: color-mix(in srgb, var(--accent) 8%, var(--surface-2));
}

.place--active svg {
  color: var(--accent);
}

.place__index {
  width: 19px;
  height: 19px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #16130d;
  font-size: 10px;
  font-weight: 700;
  flex-shrink: 0;
}

.place__address {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.place svg {
  color: var(--text-muted);
  flex-shrink: 0;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  padding-top: 2px;
  font-size: 11px;
  color: var(--text-muted);
}
</style>
