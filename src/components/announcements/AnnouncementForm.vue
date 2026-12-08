<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import AppIcon from '../AppIcon.vue'
import FormSelect from '../ui/FormSelect.vue'
import FormField from '../ui/FormField.vue'
import FormStatus from '../ui/FormStatus.vue'
import LocationPicker from './LocationPicker.vue'
import { createAnnouncement, updateAnnouncement } from '../../core/data/announcementService'
import { reverseGeocode } from '../../core/data/geoService'
import { formatDateTimeLocal } from '../../core/utils/format'
import { formatPoint, isInCity, type Point } from '../../core/constants/city'
import type { Category } from '../../core/models/Catalog'
import type {
  Announcement,
  AnnouncementLocationPayload,
} from '../../core/models/Announcement'

const props = defineProps<{
  announcement: Announcement | null
  categories: Category[]
}>()

const emit = defineEmits<{
  close: []
  saved: [announcement: Announcement]
}>()

const form = reactive({
  categoryId: String(props.announcement?.category.id ?? props.categories[0]?.id ?? ''),
  title: props.announcement?.title ?? '',
  description: props.announcement?.description ?? '',
  affectedAreas: props.announcement?.affectedAreas ?? '',
  startsAt: formatDateTimeLocal(props.announcement?.startsAt) || formatDateTimeLocal(new Date()),
  endsAt: formatDateTimeLocal(props.announcement?.endsAt),
})

const points = ref<AnnouncementLocationPayload[]>(
  (props.announcement?.locations ?? []).map((item) => ({
    address: item.address,
    lat: item.lat,
    lng: item.lng,
  })),
)

const activePoint = ref<number | null>(null)
const busy = ref(false)
const adding = ref(false)
const error = ref('')

const categoryOptions = computed(() =>
  props.categories.map((item) => ({ value: item.id, label: item.name })),
)

const isEditing = computed(() => props.announcement !== null)

const addPoint = async (point: Point) => {
  if (points.value.some((item) => Math.abs(item.lat - point.lat) < 1e-7 && Math.abs(item.lng - point.lng) < 1e-7)) {
    error.value = 'Такая точка уже есть в списке'
    return
  }

  error.value = ''
  adding.value = true
  const address = await reverseGeocode(point)
  points.value.push({
    address: address || formatPoint(point),
    lat: point.lat,
    lng: point.lng,
  })
  activePoint.value = points.value.length - 1
  adding.value = false
}

const removePoint = (index: number) => {
  points.value.splice(index, 1)
  if (activePoint.value === index) activePoint.value = null
  else if (activePoint.value !== null && activePoint.value > index) activePoint.value -= 1
}

const close = () => emit('close')

const submit = async () => {
  error.value = ''
  const categoryId = Number(form.categoryId)

  if (!categoryId) {
    error.value = 'Выберите категорию'
    return
  }
  if (form.title.trim().length < 3) {
    error.value = 'Заголовок должен содержать минимум 3 символа'
    return
  }
  if (form.description.trim().length < 3) {
    error.value = 'Текст объявления должен содержать минимум 3 символа'
    return
  }

  const startsAt = form.startsAt ? new Date(form.startsAt) : null
  if (!startsAt || Number.isNaN(startsAt.getTime())) {
    error.value = 'Укажите дату и время начала'
    return
  }

  const endsAt = form.endsAt ? new Date(form.endsAt) : null
  if (endsAt && Number.isNaN(endsAt.getTime())) {
    error.value = 'Укажите корректную дату окончания'
    return
  }
  if (endsAt && endsAt <= startsAt) {
    error.value = 'Окончание должно быть позже начала'
    return
  }

  if (!points.value.length) {
    error.value = 'Добавьте хотя бы одну точку на карте'
    return
  }

  for (const point of points.value) {
    if (point.address.trim().length < 2) {
      error.value = 'Укажите адрес для каждой точки'
      return
    }
    if (!isInCity(point.lat, point.lng)) {
      error.value = 'Одна из точек находится вне границ города'
      return
    }
  }

  busy.value = true
  try {
    const payload = {
      categoryId,
      title: form.title.trim(),
      description: form.description.trim(),
      affectedAreas: form.affectedAreas.trim(),
      startsAt: startsAt.toISOString(),
      endsAt: endsAt ? endsAt.toISOString() : null,
      locations: points.value.map((item) => ({
        address: item.address.trim(),
        lat: item.lat,
        lng: item.lng,
      })),
    }
    const saved = props.announcement
      ? await updateAnnouncement(props.announcement.id, payload)
      : await createAnnouncement(payload)
    emit('saved', saved)
  } catch (err: any) {
    error.value = err?.message || 'Не удалось сохранить объявление'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <form class="announcement-form" @submit.prevent="submit">
    <header class="head">
      <div>
        <span class="head__eyebrow">{{ isEditing ? 'Редактирование' : 'Новое объявление' }}</span>
        <h2 class="head__title">
          {{ isEditing ? 'Изменить объявление' : 'Объявление для жителей' }}
        </h2>
      </div>
      <button class="head__close" type="button" title="Закрыть" @click="close">
        <AppIcon name="close" :size="14" />
      </button>
    </header>

    <div class="body">
      <FormSelect
        id="announcement-category"
        v-model="form.categoryId"
        label="Категория"
        :options="categoryOptions"
        placeholder="Выберите категорию"
      />

      <FormField
        id="announcement-title"
        v-model="form.title"
        label="Заголовок"
        placeholder="Например, отключение холодной воды"
      />

      <div class="field">
        <div class="field__head">
          <label class="field__label" for="announcement-description">Текст объявления</label>
          <span class="field__counter">{{ form.description.length }}/2000</span>
        </div>
        <textarea
          id="announcement-description"
          v-model="form.description"
          class="textarea"
          rows="4"
          maxlength="2000"
          placeholder="Что произойдёт, почему и что делать жителям"
        ></textarea>
      </div>

      <FormField
        id="announcement-areas"
        v-model="form.affectedAreas"
        label="Районы и дома"
        placeholder="Например, Центральный район, ул. Мира 1–15"
      />

      <div class="period">
        <label class="field">
          <span class="field__label">Начало</span>
          <input v-model="form.startsAt" class="input input--date" type="datetime-local" />
        </label>
        <label class="field">
          <span class="field__label">Окончание</span>
          <input v-model="form.endsAt" class="input input--date" type="datetime-local" />
        </label>
      </div>
      <p class="hint">Без даты окончания объявление будет действовать бессрочно.</p>

      <div class="places">
        <div class="places__head">
          <span class="field__label">Точки на карте</span>
          <span class="places__count">{{ points.length }}</span>
        </div>

        <LocationPicker
          :points="points"
          @add="addPoint"
          @select="activePoint = $event"
        />

        <p v-if="adding" class="hint hint--active">Определяем адрес точки…</p>

        <div v-if="points.length" class="places__list">
          <div
            v-for="(point, index) in points"
            :key="`${point.lat},${point.lng}`"
            class="place"
            :class="{ 'place--active': activePoint === index }"
          >
            <span class="place__index">{{ index + 1 }}</span>
            <input
              v-model="point.address"
              class="input place__address"
              maxlength="300"
              placeholder="Адрес точки"
            />
            <button
              type="button"
              class="place__remove"
              title="Удалить точку"
              @click="removePoint(index)"
            >
              <AppIcon name="trash" :size="12" />
            </button>
          </div>
        </div>
        <p v-else class="hint">Кликните по карте, чтобы отметить затронутое место.</p>
      </div>

      <FormStatus :error="error" />
    </div>

    <footer class="foot">
      <button type="button" class="btn btn--outline" @click="close">Отмена</button>
      <button type="submit" class="btn btn--primary" :disabled="busy">
        {{ busy ? 'Сохраняем…' : isEditing ? 'Сохранить' : 'Опубликовать' }}
      </button>
    </footer>
  </form>
</template>

<style scoped>
.announcement-form {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  background: var(--surface);
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--border);
}

.head__eyebrow {
  display: block;
  font-size: 10.5px;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--text-muted);
  margin-bottom: 2px;
}

.head__title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.head__close {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: grid;
  place-items: center;
  color: var(--text-muted);
  flex-shrink: 0;
}

.head__close:hover {
  color: var(--text);
  background: var(--surface-2);
}

.body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 13px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.field__label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-dim);
}

.field__counter {
  font-size: 11px;
  color: var(--text-muted);
}

.textarea {
  resize: vertical;
  min-height: 92px;
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  font-size: 13px;
  line-height: 1.5;
}

.textarea::placeholder {
  color: var(--text-muted);
}

.textarea:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent);
}

.period {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.input {
  width: 100%;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  font-size: 12.5px;
}

.input:focus {
  outline: none;
  border-color: var(--accent);
}

.input--date {
  color-scheme: dark;
}

.places {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.places__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.places__count {
  min-width: 20px;
  height: 18px;
  padding: 0 6px;
  border-radius: 999px;
  display: grid;
  place-items: center;
  background: var(--surface-3);
  color: var(--text-muted);
  font-size: 10.5px;
  font-weight: 600;
}

.places__list {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.place {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 4px 6px 4px 4px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface-2);
}

.place--active {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 7%, var(--surface-2));
}

.place__index {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--accent);
  color: #1a1408;
  font-size: 10.5px;
  font-weight: 700;
  flex-shrink: 0;
}

.place__address {
  flex: 1;
  min-width: 0;
  border: none;
  background: transparent;
  padding: 4px 2px;
}

.place__address:focus {
  box-shadow: none;
}

.place__remove {
  width: 24px;
  height: 24px;
  border-radius: 5px;
  display: grid;
  place-items: center;
  color: var(--text-muted);
  flex-shrink: 0;
}

.place__remove:hover {
  color: #e07b6a;
  background: var(--surface-3);
}

.hint {
  font-size: 11.5px;
  color: var(--text-muted);
}

.hint--active {
  color: var(--accent);
}

.foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--border);
  background: var(--surface);
}

@media (max-width: 560px) {
  .period {
    grid-template-columns: 1fr;
  }
}
</style>
