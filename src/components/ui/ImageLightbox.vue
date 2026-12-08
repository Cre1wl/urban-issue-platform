<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon from '../AppIcon.vue'

const props = withDefaults(
  defineProps<{
    images: string[]
    startIndex?: number
  }>(),
  { startIndex: 0 },
)

const emit = defineEmits<{
  close: []
}>()

const index = ref(0)
const multiple = computed(() => props.images.length > 1)

const clamp = (value: number) => {
  if (!props.images.length) return 0
  return Math.min(Math.max(value, 0), props.images.length - 1)
}

watch(
  () => props.startIndex,
  (value) => {
    index.value = clamp(value)
  },
  { immediate: true },
)

const show = (value: number) => {
  index.value = clamp(value)
}

const step = (delta: number) => {
  if (!multiple.value) return
  index.value = (index.value + delta + props.images.length) % props.images.length
}

const onKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    emit('close')
    return
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    step(-1)
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    step(1)
  }
}

let previousOverflow = ''

onMounted(() => {
  document.addEventListener('keydown', onKeydown)
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = previousOverflow
})
</script>

<template>
  <Teleport to="body">
    <div class="lightbox" role="dialog" aria-modal="true" aria-label="Просмотр изображения">
      <div class="lightbox__top">
        <span class="lightbox__counter">
          {{ index + 1 }} / {{ images.length }}
        </span>
        <button class="lightbox__close" title="Закрыть" @click="emit('close')">
          <AppIcon name="close" :size="16" />
        </button>
      </div>

      <div class="lightbox__stage" @click.self="emit('close')">
        <button
          v-if="multiple"
          class="lightbox__nav lightbox__nav--prev"
          title="Предыдущее"
          @click="step(-1)"
        >
          <AppIcon name="arrow-left" :size="18" />
        </button>

        <img class="lightbox__image" :src="images[index]" alt="" @click.stop />

        <button
          v-if="multiple"
          class="lightbox__nav lightbox__nav--next"
          title="Следующее"
          @click="step(1)"
        >
          <AppIcon name="arrow-left" :size="18" />
        </button>
      </div>

      <div v-if="multiple" class="lightbox__thumbs">
        <button
          v-for="(image, thumbIndex) in images"
          :key="`${image}-${thumbIndex}`"
          class="lightbox__thumb"
          :class="{ 'lightbox__thumb--on': thumbIndex === index }"
          @click="show(thumbIndex)"
        >
          <img :src="image" alt="" />
        </button>
      </div>

      <p v-if="multiple" class="lightbox__hint">Стрелки на клавиатуре листают фотографии</p>
    </div>
  </Teleport>
</template>

<style scoped>
.lightbox {
  position: fixed;
  inset: 0;
  z-index: 120;
  display: flex;
  flex-direction: column;
  background: rgba(8, 8, 10, 0.88);
  backdrop-filter: blur(8px);
  animation: lightbox-in 0.16s ease;
}

.lightbox__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
}

.lightbox__counter {
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text-dim);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
}

.lightbox__close {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text-dim);
  transition:
    color 0.12s,
    border-color 0.12s;
}

.lightbox__close:hover {
  color: var(--text);
  border-color: var(--border-strong);
}

.lightbox__stage {
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 0 18px 8px;
}

.lightbox__image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  box-shadow: 0 24px 70px rgba(0, 0, 0, 0.65);
  background: var(--surface);
  cursor: default;
}

.lightbox__nav {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  color: var(--text-dim);
  flex-shrink: 0;
  transition:
    color 0.12s,
    background 0.12s;
}

.lightbox__nav:hover {
  color: var(--accent);
  background: var(--surface-2);
}

.lightbox__nav--next svg {
  transform: rotate(180deg);
}

.lightbox__thumbs {
  display: flex;
  justify-content: center;
  gap: 6px;
  padding: 10px 18px 4px;
  overflow-x: auto;
}

.lightbox__thumb {
  width: 58px;
  height: 44px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid var(--border);
  opacity: 0.55;
  transition:
    opacity 0.12s,
    border-color 0.12s;
  flex-shrink: 0;
}

.lightbox__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.lightbox__thumb:hover {
  opacity: 0.85;
}

.lightbox__thumb--on {
  opacity: 1;
  border-color: var(--accent);
}

.lightbox__hint {
  padding: 6px 18px 16px;
  text-align: center;
  font-size: 11px;
  color: var(--text-muted);
}

@keyframes lightbox-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@media (max-width: 700px) {
  .lightbox__stage {
    padding: 0 8px 8px;
    gap: 6px;
  }

  .lightbox__nav {
    width: 34px;
    height: 34px;
  }

  .lightbox__thumbs {
    padding: 8px 10px 4px;
  }

  .lightbox__thumb {
    width: 46px;
    height: 36px;
  }
}
</style>
