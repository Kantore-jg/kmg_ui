/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ref, watch, provide, inject, onMounted, onUnmounted } from 'vue';
import { getStoredUser, saveUser, fetchProfile } from '../api/services/auth.js';
import { getErrorMessage } from '../api/client.js';
import { createSessionActions, GUEST_USER } from './sessionActions.js';
import { createDataActions } from './dataActions.js';

const APP_KEY = Symbol('app');

export function createAppState() {
  const markets = ref([]);
  const merchants = ref([]);
  const places = ref([]);
  const blocks = ref([]);
  const requests = ref([]);
  const receipts = ref([]);
  const users = ref([]);
  const currentUser = ref(getStoredUser() || GUEST_USER);
  const loading = ref(false);
  const usersLoading = ref(false);
  const initialized = ref(false);
  const publicSupplementalLoaded = ref(false);

  const viewState = ref('PUBLIC');
  const selectedMarketId = ref(null);
  const selectedMerchantId = ref(null);
  const publicTab = ref('home');
  const adminActiveTab = ref('dashboard');
  const selectedAdminPlaceId = ref(localStorage.getItem('akaguriro.adminPlaceId') || null);
  const toast = ref(null);

  const showToast = (message, type = 'success') => {
    toast.value = { message, type };
  };

  const clearToast = () => {
    toast.value = null;
  };

  const resetSessionState = () => {
    currentUser.value = GUEST_USER;
    requests.value = [];
    receipts.value = [];
    users.value = [];
    usersLoading.value = false;
    selectedMarketId.value = null;
    selectedMerchantId.value = null;
    publicTab.value = 'home';
    adminActiveTab.value = 'dashboard';
    selectedAdminPlaceId.value = null;
    localStorage.removeItem('akaguriro.adminPlaceId');
    publicSupplementalLoaded.value = false;
    saveUser(null);
  };

  watch(toast, (newToast) => {
    if (newToast) {
      const timer = setTimeout(() => {
        toast.value = null;
      }, 4000);
      return () => clearTimeout(timer);
    }
  });

  const setViewState = (view) => {
    viewState.value = view;
    if (view === 'DASHBOARD') {
      adminActiveTab.value = 'dashboard';
    } else {
      selectedMarketId.value = null;
    }
  };

  let refreshPromise = null;

  const refreshAll = async () => {
    if (refreshPromise) return refreshPromise;

    loading.value = true;
    refreshPromise = (async () => {
      try {
        await dataActions.loadPublicCoreData();
        await ensurePublicSupplementalData();
        initialized.value = true;
        if (currentUser.value?.id) {
          void dataActions.loadAuthenticatedData().catch((error) => {
            showToast(getErrorMessage(error, 'Erreur de chargement des données utilisateur'), 'error');
          });
        } else {
          requests.value = [];
          receipts.value = [];
        }
      } catch (error) {
        showToast(getErrorMessage(error, 'Erreur de chargement des données'), 'error');
      } finally {
        loading.value = false;
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  };

  let supplementalPromise = null;
  const ensurePublicSupplementalData = async () => {
    if (publicSupplementalLoaded.value) {
      publicSupplementalLoaded.value = true;
      return;
    }

    if (supplementalPromise) return supplementalPromise;

    supplementalPromise = (async () => {
      try {
        await dataActions.loadPublicSupplementalData();
        publicSupplementalLoaded.value = true;
      } catch (error) {
        showToast(getErrorMessage(error, 'Erreur de chargement des données complémentaires'), 'error');
      } finally {
        supplementalPromise = null;
      }
    })();

    return supplementalPromise;
  };

  const refreshInBackground = () => {
    void refreshAll();
  };

  const dataActions = createDataActions({
    markets,
    merchants,
    places,
    blocks,
    requests,
    receipts,
    users,
    currentUser,
    usersLoading,
    showToast,
  });

  const handleUnauthorized = () => {
    resetSessionState();
  };

  dataActions.bindRefreshers({
    refreshPublicData: dataActions.loadPublicData,
    refreshAllData: refreshAll,
  });

  const {
    setCurrentUser,
    login,
    register,
    logout,
    updateProfile,
    updatePassword,
  } = createSessionActions({
    currentUser,
    requests,
    receipts,
    showToast,
    refreshInBackground,
    saveUser,
    resetSession: resetSessionState,
  });

  const {
    loadUsers,
    loadBlocks,
    addPlaceRequest,
    addPaymentReceipt,
    updateRequestStatus,
    updateReceiptStatus,
    addMarket,
    updateMarket,
    deleteMarket,
    addBlock,
    updateBlock,
    deleteBlock,
    addPlace,
    updatePlace,
    deletePlace,
    addUser,
    updateUser,
    deleteUser,
    toggleUserActive,
    updatePlaceStatus,
  } = dataActions;

  onMounted(() => {
    window.addEventListener('akaguriro:unauthorized', handleUnauthorized);
    void (async () => {
      if (getStoredUser()) {
        try {
          currentUser.value = await fetchProfile();
        } catch {
          resetSessionState();
          await refreshAll();
          return;
        }
      }

      await refreshAll();
    })();
  });

  onUnmounted(() => {
    window.removeEventListener('akaguriro:unauthorized', handleUnauthorized);
  });

  return {
    markets,
    merchants,
    places,
    blocks,
    requests,
    receipts,
    users,
    currentUser,
    loading,
    usersLoading,
    initialized,
    viewState,
    selectedMarketId,
    selectedMerchantId,
    publicTab,
    adminActiveTab,
    selectedAdminPlaceId,
    publicSupplementalLoaded,
    toast,
    login,
    register,
    logout,
    updateProfile,
    updatePassword,
    refreshAll,
    ensurePublicSupplementalData,
    loadUsers,
    loadBlocks,
    setCurrentUser,
    setViewState,
    setSelectedMarketId: (id) => { selectedMarketId.value = id; },
    setSelectedMerchantId: (id) => { selectedMerchantId.value = id; },
    setPublicTab: (tab) => { publicTab.value = tab; },
    setAdminActiveTab: (tab) => { adminActiveTab.value = tab; },
    addPlaceRequest,
    addPaymentReceipt,
    updateRequestStatus,
    updateReceiptStatus,
    addMarket,
    updateMarket,
    deleteMarket,
    addBlock,
    updateBlock,
    deleteBlock,
    addPlace,
    updatePlace,
    deletePlace,
    updatePlaceStatus,
    addUser,
    updateUser,
    deleteUser,
    toggleUserActive,
    showToast,
    clearToast,
  };
}

export function provideApp() {
  const state = createAppState();
  provide(APP_KEY, state);
  return state;
}

export function useApp() {
  const state = inject(APP_KEY);
  if (!state) {
    throw new Error('useApp must be used within AppProvider');
  }
  return state;
}
