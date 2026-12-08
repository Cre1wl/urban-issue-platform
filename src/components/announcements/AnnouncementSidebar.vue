<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from '../AppIcon.vue'
import { formatPeriod } from '../../core/utils/format'
import type { Category } from '../../core/models/Catalog'
import type { Announcement, AnnouncementFilters } from '../../core/models/Announcement'

const props = defineProps<{
  announcements: Announcement[]
  categories: Category[]
  loading: boolean
  activeId: number | null
  filters: AnnouncementFilters
}>()

const emit = defineEmits<{
  select: [id: number]
  'update:filters': [patch: Partial<AnnouncementFilters>]
}>()

const search = ref(props.filters.search)
let searchTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => props.filters.search,
  (value) => {
    if (value !== search.value) search.value = value
  },
)

const onSearch = () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => emit('update:filters', { search: search.value }), 300)
}

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})

const onCategory = (event: Event) => {
  const value = Number((event.target as HTMLSelectElement).value)
  emit('update:filters', { categoryId: value || null })
}

const hasFilters = computed(() => Boolean(props.filters.search || props.filters.categoryId))

const reset = () => {
  search.value = ''
  emit('update:filters', { search: '', categoryId: null })
}

const stateOf = (announcement: Announcement) => {
  const now = Date.now()
  if (announcement.endsAt && new Date(announcement.endsAt).getTime() < now) {
    return { label: 'Завершено', tone: 'done' }
  }
  if (new Date(announcement.startsAt).getTime() > now) {
    return { label: 'Ожидается', tone: 'soon' }
  }
  return { label: 'Активно', tone: 'ok' }
}
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar__head">
      <div class="sidebar__title">
        Объявления
        <span class="sidebar__title-count">{{ announcements.length }}</span>
      </div>
    </div>

    <div class="sidebar__search">
      <AppIcon name="search" class="sidebar__search-icon" />
      <input
        v-model="search"
        type="text"
        placeholder="Заголовок, адрес, район…"
        @input="onSearch"
      />
      <button v-if="search" class="sidebar__search-clear" title="Очистить" @click="reset">
        <AppIcon name="close" :size="11" />
      </button>
    </div>

    <div class="filters">
      <select class="select" :value="filters.categoryId ?? ''" @change="onCategory">
        <option value="">Все категории</option>
        <option v-for="category in categories" :key="category.id" :value="category.id">
          {{ category.name }}
        </option>
      </select>

      <div class="filters__row">
        <button v-if="hasFilters" class="filters__reset" @click="reset">Сбросить</button>
        <span v-else class="filters__hint">{{ announcements.length }} шт.</span>
      </div>
    </div>

    <div class="list">
      <div v-if="loading" class="skeleton">
        <div v-for="index in 3" :key="index" class="skeleton__item">
          <span class="skeleton__line skeleton__line--short"></span>
          <span class="skeleton__line"></span>
          <span class="skeleton__line skeleton__line--medium"></span>
        </div>
      </div>

      <template v-else-if="announcements.length">
        <button
          v-for="announcement in announcements"
          :key="announcement.id"
          class="announcement"
          :class="{ 'announcement--active': announcement.id === activeId }"
          @click="emit('select', announcement.id)"
        >
          <span class="announcement__bar" :style="{ background: announcement.category.color }"></span>

          <div class="announcement__head">
            <span class="announcement__state" :class="`announcement__state--${stateOf(announcement).tone}`">
              {{ stateOf(announcement).label }}
            </span>
            <span class="announcement__category">
              <AppIcon :name="announcement.category.icon" :size="11" />
              {{ announcement.category.name }}
            </span>
          </div>

          <span class="announcement__title">{{ announcement.title }}</span>

          <span class="announcement__period">
            <AppIcon name="calendar" :size="11" />
            {{ formatPeriod(announcement.startsAt, announcement.endsAt) }}
          </span>

          <p class="announcement__text">{{ announcement.description }}</p>

          <div v-if="announcement.affectedAreas" class="announcement__areas">
            <AppIcon name="building" :size="11" />
            <span>{{ announcement.affectedAreas }}</span>
          </div>

          <div v-if="announcement.locations.length" class="announcement__foot">
            <AppIcon name="map-pin" :size="11" />
            <span>{{ announcement.locations[0].address }}</span>
            <span v-if="announcement.locations.length > 1" class="announcement__more">
              +{{ announcement.locations.length - 1 }}
            </span>
          </div>
        </button>
      </template>

      <div v-else class="empty">
        <AppIcon name="megaphone" :size="30" />
        <div class="empty__title">{{ hasFilters ? 'Ничего не найдено' : 'Объявлений пока нет' }}</div>
        <div v-if="hasFilters">
          Попробуйте изменить запрос или сбросить фильтры
          <button class="empty__reset" @click="reset">Сбросить</button>
        </div>
        <div v-else>Здесь появятся сообщения об отключениях и плановых работах</div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  background: var(--surface);
  border-right: 1px solid var(--border);
  min-height: 0;
}

.sidebar__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px 10px;
}

.sidebar__title {
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.sidebar__title-count {
  font-size: 12px;
  font-weight: 400;
  color: var(--text-muted);
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--surface-3);
}

.sidebar__search {
  padding: 0 16px 10px;
  position: relative;
}

.sidebar__search input {
  width: 100%;
  padding: 8px 30px 8px 32px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-2);
  outline: none;
  font-size: 13px;
}

.sidebar__search input::placeholder {
  color: var(--text-muted);
}

.sidebar__search input:focus {
  border-color: var(--border-strong);
  background: var(--surface-3);
}

.sidebar__search-icon {
  position: absolute;
  left: 26px;
  top: 50%;
  transform: translateY(calc(-50% - 5px));
  color: var(--text-muted);
  pointer-events: none;
}

.sidebar__search-clear {
  position: absolute;
  right: 23px;
  top: 50%;
  transform: translateY(calc(-50% - 5px));
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: var(--text-muted);
}

.sidebar__search-clear:hover {
  color: var(--text);
  background: var(--border);
}

.filters {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 0 16px 12px;
  border-bottom: 1px solid var(--border);
}

.filters__row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-height: 16px;
}

.select {
  width: 100%;
  appearance: none;
  padding: 6px 24px 6px 9px;
  border-radius: 5px;
  border: 1px solid var(--border);
  background:
    linear-gradient(45deg, transparent 50%, var(--text-muted) 50%) right 11px center / 4px 4px no-repeat,
    linear-gradient(135deg, var(--text-muted) 50%, transparent 50%) right 7px center / 4px 4px no-repeat,
    var(--surface-2);
  color: var(--text-dim);
  font-size: 12px;
  cursor: pointer;
}

.select:hover {
  border-color: var(--border-strong);
}

.select:focus {
  outline: none;
  border-color: var(--accent);
}

.filters__reset {
  font-size: 11.5px;
  color: var(--text-muted);
  padding: 2px 4px;
  border-radius: 4px;
}

.filters__reset:hover {
  color: var(--accent);
  background: var(--surface-2);
}

.filters__hint {
  font-size: 11.5px;
  color: var(--text-muted);
}

.list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.announcement {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 11px 14px 12px 18px;
  text-align: left;
  border-bottom: 1px solid var(--border);
  transition: background 0.12s;
}

.announcement:hover {
  background: var(--surface-2);
}

.announcement--active {
  background: var(--surface-2);
}

.announcement--active::after {
  content: '';
  position: absolute;
  inset: 0;
  border-left: 2px solid var(--accent);
  pointer-events: none;
}

.announcement__bar {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  opacity: 0.9;
}

.announcement__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.announcement__state {
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.55;
}

.announcement__state--ok {
  background: color-mix(in srgb, #4caf7d 16%, transparent);
  color: #77c99a;
}

.announcement__state--soon {
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  color: var(--accent);
}

.announcement__state--done {
  background: var(--surface-3);
  color: var(--text-muted);
}

.announcement__category {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 10.5px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.announcement__title {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text);
  line-height: 1.3;
}

.announcement__period {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--text-muted);
}

.announcement__text {
  font-size: 12.5px;
  color: var(--text-dim);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.announcement__areas {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  font-size: 11px;
  color: var(--text-muted);
}

.announcement__areas svg {
  margin-top: 1.5px;
  flex-shrink: 0;
}

.announcement__areas span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.announcement__foot {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--text-muted);
  min-width: 0;
}

.announcement__foot span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.announcement__more {
  flex-shrink: 0;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--surface-3);
  font-size: 10px;
}

.skeleton {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.skeleton__item {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 16px 18px;
  border-bottom: 1px solid var(--border);
}

.skeleton__line {
  height: 9px;
  border-radius: 4px;
  background: var(--surface-3);
  animation: pulse 1.4s ease-in-out infinite;
}

.skeleton__line--short {
  width: 38%;
}

.skeleton__line--medium {
  width: 64%;
}

@keyframes pulse {
  0%,
  100% {
    opacity: 0.55;
  }
  50% {
    opacity: 0.95;
  }
}

.empty {
  margin: auto;
  text-align: center;
  padding: 32px 20px;
  color: var(--text-muted);
  font-size: 13px;
  max-width: 260px;
}

.empty svg {
  margin: 0 auto 10px;
  color: var(--border-strong);
}

.empty__title {
  color: var(--text-dim);
  margin-bottom: 4px;
  font-size: 13.5px;
  font-weight: 600;
}

.empty__reset {
  display: block;
  margin: 10px auto 0;
  color: var(--accent);
  font-size: 12.5px;
  padding: 3px 8px;
  border-radius: 4px;
}

.empty__reset:hover {
  background: var(--surface-2);
}
</style>
