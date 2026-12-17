<script setup>
import { computed, ref, watch } from 'vue';
import { Check, ChevronsUpDown, Search } from 'lucide-vue-next';
import Input from './Input.vue';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: 'Sélectionner une option' },
  searchPlaceholder: { type: String, default: 'Sélectionner ou rechercher un libellé' },
  emptyText: { type: String, default: 'Aucun résultat.' },
});

const emit = defineEmits(['update:modelValue']);
const open = ref(false);
const query = ref('');

const normalize = (value) => String(value ?? '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .trim();

const filteredOptions = computed(() => {
  const term = normalize(query.value);
  if (!term) return props.options;
  return props.options.filter((option) => normalize(`${option.label} ${option.searchText || ''}`).includes(term));
});

const selectedOption = computed(() => props.options.find((option) => String(option.value) === String(props.modelValue)));

const selectOption = (value) => {
  emit('update:modelValue', value);
  open.value = false;
};

watch(open, (isOpen) => {
  if (isOpen) query.value = '';
});
</script>

<template>
  <Popover v-model:open="open">
    <PopoverTrigger as-child>
      <button
        type="button"
        class="flex h-10 w-full items-center justify-between gap-3 rounded-md border border-slate-300 bg-white px-3 text-left text-sm text-slate-700 shadow-sm outline-none transition hover:bg-slate-50 focus:border-sky-500 focus:ring-1 focus:ring-sky-500/30"
        :aria-label="placeholder"
        aria-haspopup="listbox"
      >
        <span class="truncate" :class="!selectedOption && 'text-slate-400'">
          {{ selectedOption?.label || placeholder }}
        </span>
        <ChevronsUpDown class="h-4 w-4 shrink-0 text-slate-400" />
      </button>
    </PopoverTrigger>
    <PopoverContent align="start" :side-offset="4" class="w-[var(--radix-popover-trigger-width)] min-w-64 overflow-hidden p-0">
      <div class="max-h-64 overflow-y-auto py-1" role="listbox">
        <button
          v-for="option in filteredOptions"
          :key="String(option.value)"
          type="button"
          role="option"
          :aria-selected="String(option.value) === String(modelValue)"
          class="flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100 focus:bg-slate-100 focus:outline-none"
          @click="selectOption(option.value)"
        >
          <Check class="mt-0.5 h-4 w-4 shrink-0" :class="String(option.value) === String(modelValue) ? 'opacity-100' : 'opacity-0'" />
          <span class="min-w-0 flex-1">{{ option.label }}</span>
        </button>
        <p v-if="!filteredOptions.length" class="px-3 py-5 text-center text-sm text-slate-500">{{ emptyText }}</p>
      </div>
      <div class="border-t border-slate-200 bg-white p-2">
        <div class="relative">
          <Input v-model="query" :placeholder="searchPlaceholder" class="h-10 pr-9" @keydown.stop />
          <Search class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        </div>
      </div>
    </PopoverContent>
  </Popover>
</template>
