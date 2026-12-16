import { computed, ref, watch } from 'vue';

export function usePaginatedList(source, initialPerPage = 15) {
  const currentPage = ref(1);
  const perPage = ref(initialPerPage);
  const items = computed(() => (typeof source === 'function' ? source() : source.value) || []);
  const total = computed(() => items.value.length);
  const lastPage = computed(() => Math.max(1, Math.ceil(total.value / perPage.value)));
  const pageItems = computed(() => {
    const start = (currentPage.value - 1) * perPage.value;
    return items.value.slice(start, start + perPage.value);
  });
  const from = computed(() => (total.value ? (currentPage.value - 1) * perPage.value + 1 : 0));
  const to = computed(() => Math.min(currentPage.value * perPage.value, total.value));

  watch(items, () => { currentPage.value = 1; });
  watch(lastPage, (last) => {
    if (currentPage.value > last) currentPage.value = last;
  });

  const changePage = (page) => {
    currentPage.value = Math.min(Math.max(1, page), lastPage.value);
  };
  const changePerPage = (value) => {
    perPage.value = value;
    currentPage.value = 1;
  };

  return { currentPage, perPage, lastPage, total, from, to, pageItems, changePage, changePerPage };
}
