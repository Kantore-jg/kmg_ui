<script setup>
import { computed, onMounted, ref } from 'vue';
import { CalendarClock, History, RefreshCw } from 'lucide-vue-next';
import { fetchMarketActivities } from '../../../../api/services/data.js';
import { getErrorMessage } from '../../../../api/client.js';
import PageHeader from '../../layout/PageHeader.vue';
import Button from '../../ui/Button.vue';
import Input from '../../ui/Input.vue';
import DataTablePagination from '../../ui/DataTablePagination.vue';
import { Card, CardContent } from '../../ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../ui/table';

const localDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const today = new Date();
const fromDate = ref(localDate(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 29)));
const toDate = ref(localDate(today));
const activities = ref([]);
const loading = ref(false);
const errorMessage = ref('');
const currentPage = ref(1);
const perPage = ref(15);
const totalActivities = ref(0);
const lastPage = ref(1);
const activeTab = ref('payments');

const eventLabels = {
  'rent.submitted': 'Paiement soumis',
  'rent.approved': 'Paiement validé',
  'rent.rejected': 'Paiement rejeté',
  'place.assigned': 'Place affectée',
  'place.mutated': 'Mutation de place',
  'place.unassigned': 'Place libérée',
  'place.maintenance': 'Place mise en maintenance',
};

const periodLabel = (data) => {
  if (!data?.period_year || !data?.period_month) return '';
  return new Date(data.period_year, data.period_month - 1, 1)
    .toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
};

const eventDetails = (activity) => {
  const data = activity.data || {};
  if (activity.event_type.startsWith('rent.')) {
    const details = [];
    if (data.amount != null) details.push(`${Number(data.amount).toLocaleString('fr-FR')} BIF`);
    const period = periodLabel(data);
    if (period) details.push(period);
    if (data.reason) details.push(`Motif : ${data.reason}`);
    return details.join(' · ') || '—';
  }

  if (activity.event_type === 'place.mutated') {
    return `Affectation transférée de ${data.previous_merchant_name || '—'} vers ${activity.subject_name || 'un commerçant'}`;
  }

  if (activity.event_type === 'place.maintenance') {
    return data.previous_merchant_name
      ? `Passée en maintenance après l'affectation à ${data.previous_merchant_name}`
      : 'Place passée en maintenance';
  }

  if (activity.event_type === 'place.assigned') {
    return data.previous_merchant_name
      ? `De ${data.previous_merchant_name} vers ${activity.subject_name || 'un commerçant'}`
      : `Affectée à ${activity.subject_name || 'un commerçant'}`;
  }

  return data.previous_merchant_name
    ? `Place libérée de ${data.previous_merchant_name}`
    : 'Place libérée';
};

const formattedActivities = computed(() => activities.value.map((activity) => ({
  ...activity,
  label: eventLabels[activity.event_type] || activity.event_type,
  details: eventDetails(activity),
  occurredAt: activity.event_at
    ? new Date(activity.event_at).toLocaleString('fr-FR', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Africa/Bujumbura',
    })
    : '—',
})));

const loadActivities = async (page = 1) => {
  if (!fromDate.value || !toDate.value || fromDate.value > toDate.value) {
    errorMessage.value = 'La date de début doit précéder la date de fin.';
    return;
  }

  loading.value = true;
  errorMessage.value = '';
  currentPage.value = page;
  try {
    const result = await fetchMarketActivities({
      from: fromDate.value,
      to: toDate.value,
      category: activeTab.value,
      page,
      per_page: perPage.value,
    });
    activities.value = result.data;
    totalActivities.value = Number(result.meta.total || 0);
    lastPage.value = Math.max(1, Number(result.meta.last_page || 1));
  } catch (error) {
    errorMessage.value = getErrorMessage(error, "Impossible de charger l'historique.");
    activities.value = [];
    totalActivities.value = 0;
    lastPage.value = 1;
  } finally {
    loading.value = false;
  }
};

const setRange = (days) => {
  const end = new Date();
  toDate.value = localDate(end);
  fromDate.value = localDate(new Date(end.getFullYear(), end.getMonth(), end.getDate() - days + 1));
  void loadActivities(1);
};

const changePerPage = (value) => {
  perPage.value = value;
  void loadActivities(1);
};

const selectTab = (tab) => {
  if (activeTab.value === tab) return;
  activeTab.value = tab;
  void loadActivities(1);
};

onMounted(loadActivities);
</script>

<template>
  <div class="space-y-5">
    <PageHeader title="Historique" subtitle="Paiements des loyers et affectations des places" />

    <Card class="bs-card border shadow-sm">
      <CardContent class="flex flex-col gap-4 p-4 lg:flex-row lg:items-end lg:justify-between">
        <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div class="space-y-1.5">
            <label for="history-from" class="text-sm font-medium">Du</label>
            <Input id="history-from" v-model="fromDate" type="date" />
          </div>
          <div class="space-y-1.5">
            <label for="history-to" class="text-sm font-medium">Au</label>
            <Input id="history-to" v-model="toDate" type="date" />
          </div>
          <Button :disabled="loading" @click="loadActivities">
            <RefreshCw class="mr-2 h-4 w-4" :class="loading && 'animate-spin'" />
            Filtrer
          </Button>
        </div>
        <div class="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" :disabled="loading" @click="setRange(7)">7 jours</Button>
          <Button variant="outline" size="sm" :disabled="loading" @click="setRange(30)">30 jours</Button>
          <Button variant="outline" size="sm" :disabled="loading" @click="setRange(90)">90 jours</Button>
        </div>
      </CardContent>
    </Card>

    <p v-if="errorMessage" class="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
      {{ errorMessage }}
    </p>

    <div class="flex w-fit gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="Type d'historique">
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'payments'"
        :class="[
          'rounded-md px-4 py-2 text-sm font-semibold transition-colors',
          activeTab === 'payments' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
        ]"
        @click="selectTab('payments')"
      >
        Paiements des loyers
      </button>
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'assignments'"
        :class="[
          'rounded-md px-4 py-2 text-sm font-semibold transition-colors',
          activeTab === 'assignments' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
        ]"
        @click="selectTab('assignments')"
      >
        Affectations des places
      </button>
    </div>

    <Card class="bs-card border shadow-sm">
      <CardContent class="p-0">
        <div class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Événement</TableHead>
                <TableHead>Commerçant</TableHead>
                <TableHead>Place</TableHead>
                <TableHead>Détails</TableHead>
                <TableHead>Effectué par</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-if="loading">
                <TableCell colspan="6" class="py-10 text-center text-muted-foreground">
                  Chargement de l'historique…
                </TableCell>
              </TableRow>
              <TableRow v-else-if="!formattedActivities.length">
                <TableCell colspan="6" class="py-10 text-center text-muted-foreground">
                  <History class="mx-auto mb-2 h-5 w-5" />
                  Aucun événement sur cette période.
                </TableCell>
              </TableRow>
              <TableRow v-for="activity in formattedActivities" v-else :key="activity.id">
                <TableCell class="whitespace-nowrap">{{ activity.occurredAt }}</TableCell>
                <TableCell class="font-medium">{{ activity.label }}</TableCell>
                <TableCell>{{ activity.subject_name || '—' }}</TableCell>
                <TableCell>{{ activity.place_number || '—' }}</TableCell>
                <TableCell>{{ activity.details }}</TableCell>
                <TableCell>{{ activity.actor_name || '—' }}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
        <DataTablePagination
          :current-page="currentPage"
          :last-page="lastPage"
          :per-page="perPage"
          :total="totalActivities"
          :from="totalActivities ? (currentPage - 1) * perPage + 1 : 0"
          :to="Math.min(currentPage * perPage, totalActivities)"
          @page-change="loadActivities"
          @per-page-change="changePerPage"
        />
      </CardContent>
    </Card>
  </div>
</template>
