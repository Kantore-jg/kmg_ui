/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

<script setup>
import { computed } from 'vue';
import { useApp } from '../composables/useApp.js';
import { usePublicNavigation } from '../composables/usePublicNavigation.js';
import { MapPin, ChevronRight } from 'lucide-vue-next';
import { getAdministrativeLocationLabel } from '../utils/burundiLocations.js';

const { markets } = useApp();
const { goToMarket } = usePublicNavigation();

const market = computed(() => markets.value[0] || null);
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
    <!-- Header -->
    <div class="space-y-2">
      <!-- <h3 class="text-xs font-bold uppercase tracking-wider text-primary">Plateforme Nationale</h3> -->
      <h1 class="text-2xl font-extrabold tracking-tight text-slate-900">
        Marché Public Numérisé du Burundi
      </h1>
    </div>

    <!-- List / Cards Layout -->
    <div v-if="!market" class="text-center py-12 bg-white border border-dashed border-slate-200 rounded-3xl p-8">
      <p class="text-slate-400 text-sm mb-2">Aucun marché n'est configuré.</p>
    </div>
    <div v-else class="grid grid-cols-1 gap-6">
      <div
        :key="market.id"
        class="bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-md transition-all p-5 flex flex-col md:flex-row gap-5 group"
      >
        <!-- Left: Thumbnail image -->
        <div class="w-full md:w-44 h-40 rounded-2xl overflow-hidden shrink-0 relative bg-background">
          <img
            :src="market.image"
            :alt="market.name"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>

        <!-- Right: Core parameters -->
        <div class="flex-1 flex flex-col justify-between space-y-4">
          <div class="space-y-1.5">
            <h2 class="text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-primary transition-colors">
              {{ market.name }}
            </h2>
          <p class="text-xs text-slate-400 font-medium flex items-center gap-1">
            <MapPin class="w-3.5 h-3.5 text-primary shrink-0" />
            {{ getAdministrativeLocationLabel(market) || market.location }}
          </p>
          <p class="text-[11px] uppercase tracking-wide text-slate-400 font-semibold">
            {{ getAdministrativeLocationLabel(market) }}
          </p>
          <p class="text-xs text-slate-500 line-clamp-2 leading-relaxed pt-1 font-medium">
            {{ market.description }}
          </p>
          </div>

          <!-- Progress gauge and actions -->
          <div class="space-y-3.5">
            <!-- Occupancy state -->
            <div class="space-y-1.5 border-t border-slate-50 pt-3">
              <div class="flex justify-between items-center text-[11px] font-bold">
                <span class="text-slate-400">TAUX D'OCCUPATION :</span>
                <span class="text-slate-800">{{ market.occupiedPlaces }} / {{ market.totalPlaces }} places ({{ market.totalPlaces ? Math.round((market.occupiedPlaces / market.totalPlaces) * 100) : 0 }}%)</span>
              </div>
              <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  class="h-full rounded-full transition-all duration-500"
                  :class="(market.totalPlaces && Math.round((market.occupiedPlaces / market.totalPlaces) * 100) > 80) ? 'bg-amber-500' : 'bg-primary'"
                  :style="{ width: `${market.totalPlaces ? Math.round((market.occupiedPlaces / market.totalPlaces) * 100) : 0}%` }"
                ></div>
              </div>
            </div>

            <!-- Button -->
            <button
              @click="goToMarket(market.id)"
              class="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-all flex items-center justify-center gap-1 shadow-sm"
            >
              Consulter le plan interactif
              <ChevronRight class="w-4 h-4 text-primary" />
            </button>
          </div>
        </div>

      </div>
    </div>

    

  </div>
</template>
