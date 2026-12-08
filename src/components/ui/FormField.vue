<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '../AppIcon.vue'

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, required: true },
  type: { type: String, default: 'text' },
  placeholder: { type: String, default: '' },
  autocomplete: { type: String, default: '' },
  modelValue: { type: String, default: '' },
  revealable: { type: Boolean, default: false },
})

defineEmits(['update:modelValue'])

const revealed = ref(false)
const inputType = computed(() =>
  props.revealable && props.type === 'password' && revealed.value ? 'text' : props.type,
)
</script>

<template>
  <div class="field">
    <label class="field__label" :for="id">{{ label }}</label>
    <div class="field__control">
      <input
        :id="id"
        :type="inputType"
        :value="modelValue"
        :placeholder="placeholder"
        :autocomplete="autocomplete"
        :class="{ 'field__input--revealable': revealable }"
        @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      />
      <button
        v-if="revealable"
        type="button"
        class="field__eye"
        :aria-label="revealed ? 'Скрыть пароль' : 'Показать пароль'"
        :title="revealed ? 'Скрыть пароль' : 'Показать пароль'"
        :aria-pressed="revealed"
        @click="revealed = !revealed"
      >
        <AppIcon :name="revealed ? 'eye-off' : 'eye'" :size="15" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field__label {
  font-size: 12px;
  font-weight: 500;
  color: var(--text-dim);
}

.field__control {
  position: relative;
  display: flex;
}

.field__control input {
  width: 100%;
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  background: var(--surface-2);
  color: var(--text);
  font-size: 13px;
  transition:
    border-color 0.12s,
    box-shadow 0.12s;
}

.field__control input.field__input--revealable {
  padding-right: 38px;
}

.field__control input::placeholder {
  color: var(--text-muted);
}

.field__control input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 18%, transparent);
}

.field__eye {
  position: absolute;
  top: 1px;
  right: 1px;
  bottom: 1px;
  width: 36px;
  display: grid;
  place-items: center;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  color: var(--text-muted);
  transition:
    color 0.12s,
    background 0.12s;
}

.field__eye:hover {
  color: var(--text);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
}

.field__eye:focus-visible {
  outline: none;
  color: var(--text);
  box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--accent) 45%, transparent);
}
</style>
