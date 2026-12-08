<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import AppIcon from '../AppIcon.vue'
import { useAnnouncementsMap } from '../../composables/useAnnouncementsMap'
import { contrastText } from '../../core/utils/color'
import { formatPeriod, plural } from '../../core/utils/format'
import type { Announcement, AnnouncementLocation } from '../../core/models/Announcement'

const props = defineProps<{
  announcements: Announcement[]
  selectedId: number | null
}>()

const emit = defineEmits<{
  select: [id: number | null]
  open: [id: number]
}>()

const mapEl = useTemplateRef<HTMLElement>('map')
const popupEl = useTemplateRef<HTMLElement>('popup')
const focusLabelEl = useTemplateRef<HTMLElement>('focusLabel')

const popupAnnouncement = ref<Announcement | null>(null)
const popupLocation = ref<AnnouncementLocation | null>(null)
const focusedLocation = ref<{ index: number; address: string; color: string } | null>(null)

const selectedRef = computed(() => props.selectedId)
const announcementsRef = computed(() => props.announcements)

const { cursor, hidePopup, focusLocation, clearFocus } = useAnnouncementsMap({
  target: mapEl,
  popupEl,
  focusLabelEl,
  announcements: announcementsRef,
  selectedId: selectedRef,
  onSelect: (id) => {
    if (id === null) popupAnnouncement.value = null
    emit('select', id)
  },
  onOpen: (announcement, location) => {
    popupAnnouncement.value = announcement
    popupLocation.value = location
  },
  onFocusLocation: (location) => {
    focusedLocation.value = location
  },
})

const closePopup = () => {
  popupAnnouncement.value = null
  popupLocation.value = null
  hidePopup()
}

const openDetails = () => {
  if (!popupAnnouncement.value) return
  emit('open', popupAnnouncement.value.id)
  closePopup()
}

const counts = computed(() => {
  const result = new Map<number, number>()
  for (const announcement of props.announcements) {
    const value = result.get(announcement.category.id) ?? 0
    result.set(announcement.category.id, value + announcement.locations.length)
  }
  return result
})

const categories = computed(() => {
  const seen = new Map<number, Announcement['category']>()
  for (const announcement of props.announcements) {
    seen.set(announcement.category.id, announcement.category)
  }
  return [...seen.values()].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
})

const categoryStyle = (announcement: Announcement) => ({
  background: announcement.category.color,
  color: contrastText(announcement.category.color),
})

const locationCount = computed(() =>
  props.announcements.reduce((sum, item) => sum + item.locations.length, 0),
)

defineExpose({ focusLocation, clearFocus })
</script>

<template>
  <main class="map-wrap">
    <div ref="map" class="map"></div>

    <div ref="focusLabel" class="focus-label">
      <template v-if="focusedLocation">
        <span
          class="focus-label__badge"
          :style="{ background: focusedLocation.color }"
        >
          {{ focusedLocation.index + 1 }}
        </span>
        <AppIcon name="map-pin" :size="12" />
        <span class="focus-label__address">{{ focusedLocation.address }}</span>
      </template>
    </div>

    <div ref="popup" class="popup">
      <template v-if="popupAnnouncement">
        <button class="popup__close" title="Закрыть" @click.stop="closePopup">
          <AppIcon name="close" :size="12" />
        </button>

        <div class="popup__body">
          <div class="popup__tags">
            <span class="popup__tag" :style="categoryStyle(popupAnnouncement)">
              <AppIcon :name="popupAnnouncement.category.icon" :size="11" />
              {{ popupAnnouncement.category.name }}
            </span>
          </div>

          <p class="popup__title">{{ popupAnnouncement.title }}</p>

          <div class="popup__period">
            <AppIcon name="calendar" :size="12" />
            {{ formatPeriod(popupAnnouncement.startsAt, popupAnnouncement.endsAt) }}
          </div>

          <div v-if="popupLocation" class="popup__address">
            <AppIcon name="map-pin" :size="12" />
            {{ popupLocation.address }}
          </div>

          <button class="btn btn--primary btn--block btn--sm" @click.stop="openDetails">
            Подробнее
          </button>
        </div>
      </template>
    </div>

    <section v-if="categories.length" class="legend">
      <header class="legend__head">
        <span>Категории</span>
        <span class="legend__count">{{ categories.length }}</span>
      </header>

      <div class="legend__list">
        <div v-for="category in categories" :key="category.id" class="legend__item">
          <span
            class="legend__swatch"
            :style="{ background: category.color, color: contrastText(category.color) }"
          >
            <AppIcon :name="category.icon" :size="11" />
          </span>
          <span class="legend__name">{{ category.name }}</span>
          <span class="legend__number">{{ counts.get(category.id) ?? 0 }}</span>
        </div>
      </div>
    </section>

    <div class="map-readout">
      <span class="map-readout__label">курсор</span>
      <span class="map-readout__value">{{ cursor || '—' }}</span>
    </div>

    <div class="map-counter">
      {{ announcements.length }} {{ plural(announcements.length, 'объявление', 'объявления', 'объявлений') }}
      · {{ locationCount }} {{ plural(locationCount, 'точка', 'точки', 'точек') }}
    </div>
  </main>
</template>

<style scoped>
.map-wrap {
  position: relative;
  min-width: 0;
  background: var(--bg);
}

.map {
  width: 100%;
  height: 100%;
}

.map :deep(.ol-layer:first-child > canvas) {
  filter: brightness(1.3) saturate(1.4) contrast(1.1);
}

.map :deep(.ol-zoom) {
  top: 12px;
  left: 12px;
  background: transparent;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.map :deep(.ol-zoom button) {
  width: 32px;
  height: 32px;
  background: var(--surface);
  color: var(--text-dim);
  border: none;
  border-radius: 0;
  font-size: 16px;
  transition:
    background 0.12s,
    color 0.12s;
}

.map :deep(.ol-zoom button:hover) {
  background: var(--surface-3);
  color: var(--accent);
}

.map :deep(.ol-attribution) {
  background: rgba(21, 21, 26, 0.8);
  backdrop-filter: blur(4px);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 2px 6px;
}

.map :deep(.ol-attribution ul) {
  font-size: 10.5px;
  color: var(--text-muted);
}

.map :deep(.ol-attribution a) {
  color: var(--text-dim);
  text-decoration: none;
}

.map :deep(.ol-attribution a:hover) {
  color: var(--accent);
}

.map :deep(.ol-scale-line) {
  left: 12px;
  bottom: 12px;
  background: rgba(21, 21, 26, 0.8);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 4px 6px;
}

.map :deep(.ol-scale-line-inner) {
  color: var(--text-dim);
  border-color: var(--text-dim);
  font-size: 10px;
}

.legend {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 5;
  width: 204px;
  border-radius: var(--radius-sm);
  background: rgba(21, 21, 26, 0.9);
  backdrop-filter: blur(6px);
  border: 1px solid var(--border);
  overflow: hidden;
}

.legend__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 11px;
  border-bottom: 1px solid var(--border);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.legend__count {
  font-size: 10.5px;
}

.legend__list {
  overflow-y: auto;
  max-height: 260px;
  padding: 5px;
}

.legend__item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 6px;
  border-radius: 5px;
  color: var(--text-dim);
}

.legend__swatch {
  width: 19px;
  height: 19px;
  border-radius: 5px;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.legend__name {
  flex: 1;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.legend__number {
  font-size: 11px;
  color: var(--text-muted);
}

.map-readout {
  position: absolute;
  left: 12px;
  bottom: 42px;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px;
  border-radius: var(--radius-sm);
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text-dim);
  font-size: 11.5px;
}

.map-readout__label {
  color: var(--text-muted);
  text-transform: uppercase;
  font-size: 9.5px;
  letter-spacing: 0.06em;
}

.map-readout__value {
  font-family: var(--mono);
  letter-spacing: -0.01em;
}

.map-counter {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 5;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(21, 21, 26, 0.85);
  border: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 11.5px;
}

.focus-label {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 280px;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(21, 21, 26, 0.96);
  border: 1px solid var(--border-strong);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.55);
  color: var(--text-dim);
  font-size: 12px;
  white-space: nowrap;
}

.focus-label::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -5px;
  width: 8px;
  height: 8px;
  transform: translateX(-50%) rotate(45deg);
  background: rgba(21, 21, 26, 0.96);
  border-right: 1px solid var(--border-strong);
  border-bottom: 1px solid var(--border-strong);
}

.focus-label__badge {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #16130d;
  font-size: 10px;
  font-weight: 700;
  flex-shrink: 0;
}

.focus-label__address {
  max-width: 216px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.focus-label svg {
  color: var(--accent);
  flex-shrink: 0;
}

.popup {
  width: 286px;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: 10px;
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.55);
  overflow: hidden;
}

.popup__close {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(15, 15, 17, 0.75);
  color: var(--text-dim);
  z-index: 2;
}

.popup__close:hover {
  color: #fff;
  background: rgba(15, 15, 17, 0.95);
}

.popup__body {
  padding: 13px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.popup__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.popup__tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
}

.popup__title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  line-height: 1.35;
}

.popup__period,
.popup__address {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 11.5px;
  color: var(--text-muted);
}

.popup__period svg,
.popup__address svg {
  margin-top: 1px;
  flex-shrink: 0;
}

@media (max-width: 700px) {
  .legend {
    display: none;
  }
}
</style>
