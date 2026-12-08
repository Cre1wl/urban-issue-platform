<script setup lang="ts">
import { computed, onMounted, reactive, ref, useTemplateRef, watch } from 'vue'
import AppHeader from '../components/AppHeader.vue'
import AppIcon from '../components/AppIcon.vue'
import AnnouncementSidebar from '../components/announcements/AnnouncementSidebar.vue'
import AnnouncementMap from '../components/announcements/AnnouncementMap.vue'
import AnnouncementDetails from '../components/announcements/AnnouncementDetails.vue'
import { fetchAnnouncements } from '../core/data/announcementService'
import { fetchCategories } from '../core/data/categoryService'
import type { Category } from '../core/models/Catalog'
import type { Announcement, AnnouncementFilters } from '../core/models/Announcement'

const announcements = ref<Announcement[]>([])
const categories = ref<Category[]>([])
const loading = ref(false)
const listError = ref('')

const filters = reactive<AnnouncementFilters>({
  search: '',
  categoryId: null,
})

const selectedId = ref<number | null>(null)
const detailsId = ref<number | null>(null)
const mapRef = useTemplateRef<{
  focusLocation: (id: number, index: number) => void
  clearFocus: () => void
}>('map')

let requestId = 0

const loadAnnouncements = async () => {
  const current = ++requestId
  loading.value = true
  listError.value = ''
  try {
    const result = await fetchAnnouncements({ ...filters })
    if (current === requestId) {
      announcements.value = result
      if (selectedId.value && !result.some((item) => item.id === selectedId.value)) {
        selectedId.value = null
        detailsId.value = null
      }
    }
  } catch (err: any) {
    if (current === requestId) listError.value = err?.message || 'Не удалось загрузить объявления'
  } finally {
    if (current === requestId) loading.value = false
  }
}

onMounted(async () => {
  const [loadedCategories] = await Promise.allSettled([
    fetchCategories('announcement'),
    loadAnnouncements(),
  ])
  if (loadedCategories.status === 'fulfilled') categories.value = loadedCategories.value
})

watch(filters, loadAnnouncements, { deep: true })

const onFilters = (patch: Partial<AnnouncementFilters>) => {
  Object.assign(filters, patch)
}

const selectFromList = (id: number) => {
  selectedId.value = id
  detailsId.value = id
}

const selectFromMap = (id: number | null) => {
  selectedId.value = id
}

const openFromMap = (id: number) => {
  selectedId.value = id
  detailsId.value = id
}

const detailsAnnouncement = computed(
  () => announcements.value.find((item) => item.id === detailsId.value) ?? null,
)

const focusLocation = (index: number) => {
  if (!detailsAnnouncement.value) return
  mapRef.value?.focusLocation(detailsAnnouncement.value.id, index)
}

const closeDetails = () => {
  detailsId.value = null
  mapRef.value?.clearFocus()
}
</script>

<template>
  <div class="announcements-page">
    <AppHeader />

    <div class="workspace">
      <AnnouncementSidebar
        class="column"
        :announcements="announcements"
        :categories="categories"
        :loading="loading"
        :active-id="selectedId"
        :filters="filters"
        @select="selectFromList"
        @update:filters="onFilters"
      />

      <AnnouncementMap
        ref="map"
        :announcements="announcements"
        :selected-id="selectedId"
        @select="selectFromMap"
        @open="openFromMap"
      />

      <div v-if="listError" class="toast">
        <AppIcon name="warning" :size="14" />
        {{ listError }}
        <button class="toast__close" @click="listError = ''">
          <AppIcon name="close" :size="11" />
        </button>
      </div>

      <Transition name="slide">
        <div v-if="detailsAnnouncement" class="details-layer">
          <AnnouncementDetails
            :key="detailsAnnouncement.id"
            :announcement="detailsAnnouncement"
            @close="closeDetails"
            @focus="focusLocation"
          />
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.announcements-page {
  height: 100%;
  display: grid;
  grid-template-rows: 58px 1fr;
  overflow: hidden;
}

.workspace {
  position: relative;
  display: grid;
  grid-template-columns: 340px 1fr;
  min-height: 0;
}

.column {
  min-height: 0;
}

.details-layer {
  position: absolute;
  top: 12px;
  right: 12px;
  bottom: 12px;
  width: 390px;
  z-index: 8;
  min-height: 0;
}

.toast {
  position: absolute;
  left: 50%;
  bottom: 44px;
  transform: translateX(-50%);
  z-index: 9;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  background: var(--surface);
  border: 1px solid #b3473b;
  color: #e8a096;
  font-size: 12px;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.5);
}

.toast__close {
  width: 18px;
  height: 18px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: inherit;
}

.toast__close:hover {
  background: rgba(255, 255, 255, 0.08);
}

.slide-enter-active,
.slide-leave-active {
  transition:
    transform 0.18s ease,
    opacity 0.18s ease;
}

.slide-enter-from,
.slide-leave-to {
  transform: translateX(18px);
  opacity: 0;
}

@media (max-width: 1100px) {
  .details-layer {
    width: 360px;
  }
}

@media (max-width: 900px) {
  .workspace {
    grid-template-columns: 300px 1fr;
  }

  .details-layer {
    width: calc(100% - 24px);
    left: 12px;
  }
}
</style>
