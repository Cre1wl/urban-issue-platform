<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import AppIcon from '../AppIcon.vue'
import FormStatus from '../ui/FormStatus.vue'
import AnnouncementForm from './AnnouncementForm.vue'
import {
  deleteAnnouncement,
  fetchAnnouncements,
  setAnnouncementActive,
} from '../../core/data/announcementService'
import { fetchAllCategories } from '../../core/data/categoryService'
import { formatPeriod, plural } from '../../core/utils/format'
import type { Category } from '../../core/models/Catalog'
import type { Announcement } from '../../core/models/Announcement'

const emit = defineEmits<{
  changed: []
}>()

const categories = ref<Category[]>([])
const announcements = ref<Announcement[]>([])
const loading = ref(true)
const error = ref('')
const notice = ref('')
const busyId = ref<number | null>(null)

const filters = reactive({
  search: '',
  categoryId: null as number | null,
})

const formOpen = ref(false)
const editing = ref<Announcement | null>(null)

let searchTimer: ReturnType<typeof setTimeout> | null = null

const loadCategories = async () => {
  try {
    categories.value = await fetchAllCategories('announcement')
  } catch (err: any) {
    error.value = err?.message || 'Не удалось загрузить категории объявлений'
  }
}

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    announcements.value = await fetchAnnouncements({
      search: filters.search,
      categoryId: filters.categoryId,
      includeInactive: true,
    })
  } catch (err: any) {
    error.value = err?.message || 'Не удалось загрузить объявления'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await loadCategories()
  await load()
})

watch(
  () => filters.categoryId,
  load,
)

watch(
  () => filters.search,
  () => {
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(load, 300)
  },
)

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})

const total = computed(() => announcements.value.length)

const openCreate = () => {
  editing.value = null
  formOpen.value = true
  notice.value = ''
}

const openEdit = (announcement: Announcement) => {
  editing.value = announcement
  formOpen.value = true
  notice.value = ''
}

const closeForm = () => {
  formOpen.value = false
  editing.value = null
}

const onSaved = async (saved: Announcement) => {
  const wasEditing = editing.value !== null
  closeForm()
  notice.value = wasEditing ? 'Объявление обновлено' : 'Объявление опубликовано'
  const index = announcements.value.findIndex((item) => item.id === saved.id)
  if (index !== -1) announcements.value[index] = saved
  await load()
  emit('changed')
}

const toggleActive = async (announcement: Announcement) => {
  busyId.value = announcement.id
  error.value = ''
  notice.value = ''
  try {
    const updated = await setAnnouncementActive(announcement.id, !announcement.isActive)
    const index = announcements.value.findIndex((item) => item.id === announcement.id)
    if (index !== -1) announcements.value[index] = updated
    notice.value = updated.isActive ? 'Объявление опубликовано' : 'Объявление скрыто'
    emit('changed')
  } catch (err: any) {
    error.value = err?.message || 'Не удалось изменить объявление'
  } finally {
    busyId.value = null
  }
}

const remove = async (announcement: Announcement) => {
  if (!window.confirm(`Удалить объявление «${announcement.title}»?`)) return
  busyId.value = announcement.id
  error.value = ''
  notice.value = ''
  try {
    await deleteAnnouncement(announcement.id)
    announcements.value = announcements.value.filter((item) => item.id !== announcement.id)
    notice.value = 'Объявление удалено'
    emit('changed')
  } catch (err: any) {
    error.value = err?.message || 'Не удалось удалить объявление'
  } finally {
    busyId.value = null
  }
}

const statusOf = (announcement: Announcement) => {
  if (!announcement.isActive) return { label: 'Скрыто', tone: 'off' }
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
  <section class="manager">
    <header class="head">
      <div>
        <h2>Объявления</h2>
        <p>Информация для жителей об отключениях, авариях и плановых работах</p>
      </div>
      <button class="btn btn--primary btn--sm" @click="openCreate">
        <AppIcon name="plus" />
        Новое объявление
      </button>
    </header>

    <FormStatus :error="error" :notice="notice" />

    <div class="filters">
      <div class="search">
        <AppIcon name="search" :size="13" />
        <input v-model="filters.search" class="input" placeholder="Заголовок, адрес, район" />
      </div>

      <select v-model="filters.categoryId" class="select">
        <option :value="null">Все категории</option>
        <option v-for="category in categories" :key="category.id" :value="category.id">
          {{ category.name }}
        </option>
      </select>

      <button class="btn btn--outline btn--sm" :disabled="loading" @click="load">
        <AppIcon name="refresh" :size="12" />
        Обновить
      </button>

      <span class="count">{{ total }} {{ plural(total, 'объявление', 'объявления', 'объявлений') }}</span>
    </div>

    <div class="table-wrap">
      <table class="table">
        <thead>
          <tr>
            <th>Объявление</th>
            <th>Категория</th>
            <th>Места</th>
            <th>Статус</th>
            <th>Автор</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="6" class="table__empty">Загрузка…</td>
          </tr>
          <tr v-else-if="!announcements.length">
            <td colspan="6" class="table__empty">Объявлений пока нет</td>
          </tr>
          <template v-else>
            <tr v-for="announcement in announcements" :key="announcement.id">
              <td>
                <div class="cell">
                  <span class="cell__title">{{ announcement.title }}</span>
                  <span class="cell__text">{{ announcement.description }}</span>
                  <span class="cell__period">
                    <AppIcon name="calendar" :size="11" />
                    {{ formatPeriod(announcement.startsAt, announcement.endsAt) }}
                  </span>
                </div>
              </td>
              <td>
                <span class="cat">
                  <span class="cat__dot" :style="{ background: announcement.category.color }"></span>
                  {{ announcement.category.name }}
                </span>
              </td>
              <td class="table__muted">{{ announcement.locations.length }}</td>
              <td>
                <span class="state" :class="`state--${statusOf(announcement).tone}`">
                  {{ statusOf(announcement).label }}
                </span>
              </td>
              <td class="table__muted">{{ announcement.author?.nickname || '—' }}</td>
              <td class="table__actions">
                <button class="icon-action" title="Изменить" @click="openEdit(announcement)">
                  <AppIcon name="edit" :size="13" />
                </button>
                <button
                  class="icon-action"
                  :title="announcement.isActive ? 'Скрыть' : 'Опубликовать'"
                  :disabled="busyId === announcement.id"
                  @click="toggleActive(announcement)"
                >
                  <AppIcon :name="announcement.isActive ? 'eye-off' : 'eye'" :size="13" />
                </button>
                <button
                  class="icon-action icon-action--danger"
                  title="Удалить"
                  :disabled="busyId === announcement.id"
                  @click="remove(announcement)"
                >
                  <AppIcon name="trash" :size="13" />
                </button>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <p class="hint">
      Скрытые объявления не показываются жителям, но остаются доступны в этой панели.
    </p>

    <Teleport to="body">
      <div v-if="formOpen" class="modal-backdrop" @click.self="closeForm">
        <div class="modal">
          <AnnouncementForm
            :announcement="editing"
            :categories="categories"
            @close="closeForm"
            @saved="onSaved"
          />
        </div>
      </div>
    </Teleport>
  </section>
</template>

<style scoped>
.manager {
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.head h2 {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.head p {
  font-size: 12.5px;
  color: var(--text-muted);
  margin-top: 2px;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 7px;
}

.search {
  position: relative;
}

.search svg {
  position: absolute;
  left: 9px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
}

.search .input {
  padding-left: 29px;
  width: 230px;
}

.input {
  padding: 7px 9px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  font-size: 12.5px;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
}

.select {
  appearance: none;
  padding: 7px 28px 7px 10px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background:
    linear-gradient(45deg, transparent 50%, var(--text-muted) 50%) right 12px center / 4px 4px no-repeat,
    linear-gradient(135deg, var(--text-muted) 50%, transparent 50%) right 8px center / 4px 4px no-repeat,
    var(--surface-2);
  color: var(--text-dim);
  font-size: 12px;
  cursor: pointer;
}

.select:focus {
  outline: none;
  border-color: var(--accent);
}

.count {
  margin-left: auto;
  font-size: 12px;
  color: var(--text-muted);
}

.table-wrap {
  border: 1px solid var(--border);
  border-radius: 10px;
  overflow: hidden;
  background: var(--surface);
}

.table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12.5px;
}

.table th {
  text-align: left;
  padding: 9px 12px;
  background: var(--surface-2);
  color: var(--text-muted);
  font-size: 10.5px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  border-bottom: 1px solid var(--border);
  white-space: nowrap;
}

.table td {
  padding: 9px 12px;
  border-bottom: 1px solid var(--border);
  vertical-align: middle;
}

.table tr:last-child td {
  border-bottom: none;
}

.table__empty {
  text-align: center;
  color: var(--text-muted);
  padding: 26px 12px !important;
}

.table__muted {
  color: var(--text-muted);
}

.table__actions {
  text-align: right;
  white-space: nowrap;
}

.cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-width: 430px;
}

.cell__title {
  color: var(--text-dim);
  font-weight: 500;
}

.cell__text {
  font-size: 11.5px;
  color: var(--text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.cell__period {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--text-muted);
}

.cat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--text-dim);
  white-space: nowrap;
}

.cat__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.state {
  display: inline-flex;
  align-items: center;
  padding: 1px 8px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 600;
  white-space: nowrap;
}

.state--ok {
  background: color-mix(in srgb, #4caf7d 16%, transparent);
  color: #77c99a;
}

.state--soon {
  background: color-mix(in srgb, var(--accent) 16%, transparent);
  color: var(--accent);
}

.state--done,
.state--off {
  background: var(--surface-3);
  color: var(--text-muted);
}

.icon-action {
  width: 26px;
  height: 26px;
  border-radius: 5px;
  display: inline-grid;
  place-items: center;
  color: var(--text-muted);
  margin-left: 2px;
}

.icon-action:hover:not(:disabled) {
  background: var(--surface-2);
  color: var(--text);
}

.icon-action--danger:hover:not(:disabled) {
  color: #e07b6a;
}

.icon-action:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.hint {
  font-size: 11.5px;
  color: var(--text-muted);
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(8, 8, 10, 0.62);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.modal {
  width: 560px;
  max-width: 100%;
  height: min(780px, calc(100vh - 48px));
  display: flex;
}

.modal :deep(.announcement-form) {
  width: 100%;
  border: 1px solid var(--border-strong);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.55);
}

@media (max-width: 900px) {
  .table-wrap {
    overflow-x: auto;
  }

  .table {
    min-width: 820px;
  }
}
</style>
