import React, { useEffect, useMemo, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import {
  HeartHandshake,
  Moon,
  Package,
  ShoppingCart,
  Sun,
} from 'lucide-react';
import { CoupleHubView } from './components/CoupleHubView.tsx';
import { InventoryView } from './components/InventoryView.tsx';
import { ItemModal } from './components/ItemModal.tsx';
import { ShoppingListView } from './components/ShoppingListView.tsx';
import {
  addExtraShoppingItem,
  addInventoryItem,
  adjustItemStock,
  buildShoppingList,
  buildWhatsAppShoppingText,
  clearPurchasedSession,
  completeShoppingEntry,
  getPartnerById,
  needsRestock,
  removeExtraShoppingItem,
  removeInventoryItem,
  setShoppingBuyQuantity,
  simulatePartnerAction,
  toggleItemManualNeeded,
  undoPurchasedEntry,
  updateInventoryItemDetails,
} from './engine/inventoryEngine.ts';
import {
  shareOrCopyText,
  syncNativeStatusBar,
  triggerSuccessHaptic,
  triggerTapHaptic,
} from './services/capacitorBridge.ts';
import {
  createSyncChannel,
  loadHouseholdState,
  loadThemePreference,
  resetHouseholdToDemo,
  saveHouseholdState,
  saveThemePreference,
} from './services/storageSync.ts';
import type {
  CategoryId,
  HouseholdState,
  InventoryItem,
  PartnerProfile,
  UnitType,
} from './types/household.ts';

type ActiveTab = 'inventory' | 'shopping' | 'couple';

export const App: React.FC = () => {
  const [state, setState] = useState<HouseholdState>(() => loadHouseholdState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('inventory');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [toastText, setToastText] = useState<string | null>(null);

  // Modal de agregar / editar producto
  const [modalOpen, setModalOpen] = useState(false);
  const [modalCategory, setModalCategory] = useState<CategoryId | undefined>(undefined);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  const tabIdRef = useRef(`tab_${Math.random().toString(36).slice(2, 9)}`);
  const syncRef = useRef<ReturnType<typeof createSyncChannel> | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastText(null);
    }, 3400);
  };

  // Tema claro / oscuro
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
    void syncNativeStatusBar(theme === 'dark');
  }, [theme]);

  // Canal de sincronización en vivo entre pestañas
  useEffect(() => {
    const channel = createSyncChannel(tabIdRef.current, (envelope) => {
      setState((prev) => ({
        ...envelope.state,
        // Mantenemos el perfil activo de esta pestaña para permitir probar ambos a la vez
        activePartnerId: prev.activePartnerId,
      }));
      if (envelope.summaryText) {
        showToast(envelope.summaryText);
      }
    });
    syncRef.current = channel;
    return () => channel.close();
  }, []);

  // Botón Atrás nativo de Android
  useEffect(() => {
    const subPromise = CapApp.addListener('backButton', () => {
      if (modalOpen) {
        setModalOpen(false);
        return;
      }
      if (activeTab !== 'inventory') {
        setActiveTab('inventory');
        return;
      }
      void CapApp.exitApp();
    });
    return () => {
      void subPromise.then((h) => h.remove());
    };
  }, [modalOpen, activeTab]);

  const commitState = (next: HouseholdState, remoteSummary?: string) => {
    setState(next);
    saveHouseholdState(next);
    syncRef.current?.broadcast(next, remoteSummary);
  };

  const shoppingCount = useMemo(() => buildShoppingList(state).length, [state]);
  const activePartner = getPartnerById(state, state.activePartnerId);

  // Handlers de Inventario
  const handleAdjustStock = (itemId: string, delta: number) => {
    void triggerTapHaptic();
    const before = state.items.find((i) => i.id === itemId);
    const wasInCart = before ? needsRestock(before) : false;
    const next = adjustItemStock(state, itemId, delta);
    const after = next.items.find((i) => i.id === itemId);
    const nowInCart = after ? needsRestock(after) : false;

    const remoteMsg = after
      ? `${activePartner.avatar} ${activePartner.name} ${delta < 0 ? 'descontó' : 'agregó'} ${after.emoji} ${after.name}`
      : undefined;

    commitState(next, remoteMsg);

    if (!wasInCart && nowInCart && after) {
      showToast(`${after.emoji} ${after.name} pasó automático a Compras`);
    }
  };

  const handleToggleManualLow = (itemId: string) => {
    void triggerTapHaptic();
    const next = toggleItemManualNeeded(state, itemId);
    const after = next.items.find((i) => i.id === itemId);
    commitState(
      next,
      after
        ? `${activePartner.avatar} ${activePartner.name} actualizó "${after.name}"`
        : undefined
    );
    if (after?.manualNeeded) {
      showToast(`${after.emoji} "${after.name}" enviado a la Lista del Súper`);
    }
  };

  const handleSaveNewItem = (data: {
    name: string;
    category: CategoryId;
    emoji: string;
    quantity: number;
    minStock: number;
    unit: UnitType;
    note?: string;
  }) => {
    void triggerSuccessHaptic();
    const next = addInventoryItem(state, data);
    commitState(
      next,
      `${activePartner.avatar} ${activePartner.name} agregó ${data.emoji} ${data.name}`
    );
    showToast(`${data.emoji} ${data.name} guardado en el inventario`);
  };

  const handleUpdateExistingItem = (
    itemId: string,
    patch: {
      name: string;
      category: CategoryId;
      emoji: string;
      minStock: number;
      unit: UnitType;
      note?: string;
    },
    newQuantity: number
  ) => {
    void triggerTapHaptic();
    let next = updateInventoryItemDetails(state, itemId, patch);
    const current = next.items.find((i) => i.id === itemId);
    if (current && current.quantity !== newQuantity) {
      next = adjustItemStock(next, itemId, newQuantity - current.quantity);
    }
    commitState(next);
    showToast(`Cambios guardados en ${patch.name}`);
  };

  const handleDeleteItem = (itemId: string) => {
    void triggerTapHaptic();
    const target = state.items.find((i) => i.id === itemId);
    const next = removeInventoryItem(state, itemId);
    commitState(next);
    if (target) showToast(`${target.name} eliminado del inventario`);
  };

  // Handlers de Lista del Súper
  const handleCompleteShoppingItem = (
    sourceType: 'inventory' | 'extra',
    id: string
  ) => {
    void triggerSuccessHaptic();
    const next = completeShoppingEntry(state, sourceType, id);
    const latestPurchase = next.purchasedSession[0];
    const summary = latestPurchase
      ? `${activePartner.avatar} ${activePartner.name} compró ${latestPurchase.emoji} ${latestPurchase.name}`
      : undefined;
    commitState(next, summary);

    if (latestPurchase) {
      showToast(
        sourceType === 'inventory'
          ? `✅ ${latestPurchase.name} repuesto (+${latestPurchase.quantityBought} ${latestPurchase.unit} en casa)`
          : `✅ Extra comprado: ${latestPurchase.name}`
      );
    }
  };

  const handleAdjustBuyQty = (
    sourceType: 'inventory' | 'extra',
    id: string,
    nextQty: number
  ) => {
    void triggerTapHaptic();
    commitState(setShoppingBuyQuantity(state, sourceType, id, nextQty));
  };

  const handleAddExtra = (input: {
    name: string;
    category?: CategoryId;
    saveToInventory: boolean;
  }) => {
    void triggerSuccessHaptic();
    const next = addExtraShoppingItem(state, {
      name: input.name,
      category: input.category,
      saveToInventory: input.saveToInventory,
    });
    commitState(
      next,
      `${activePartner.avatar} ${activePartner.name} anotó "${input.name}" en Compras`
    );
    showToast(
      input.saveToInventory
        ? `📦 "${input.name}" guardado en inventario y lista del súper`
        : `✨ "${input.name}" sumado a la lista del súper`
    );
  };

  const handleUndoPurchase = (purchaseId: string) => {
    void triggerTapHaptic();
    commitState(undoPurchasedEntry(state, purchaseId));
  };

  const handleShareWhatsApp = async () => {
    void triggerTapHaptic();
    const text = buildWhatsAppShoppingText(state);
    const result = await shareOrCopyText(
      `Lista de Compras — ${state.householdName}`,
      text
    );
    if (result === 'copied') {
      showToast('📋 Lista copiada al portapapeles (lista para pegar en WhatsApp)');
    }
  };

  // Handlers de Pareja
  const handleSwitchPartner = (partnerId: string) => {
    if (partnerId === state.activePartnerId) return;
    void triggerTapHaptic();
    const nextPartner = getPartnerById(state, partnerId);
    const next = { ...state, activePartnerId: partnerId };
    setState(next);
    saveHouseholdState(next);
    showToast(`Usando la app como ${nextPartner.avatar} ${nextPartner.name}`);
  };

  const handleUpdatePartner = (
    partnerId: string,
    patch: Partial<PartnerProfile>
  ) => {
    const nextPartners = state.partners.map((p) =>
      p.id === partnerId ? { ...p, ...patch } : p
    ) as [PartnerProfile, PartnerProfile];
    commitState({ ...state, partners: nextPartners });
  };

  const handleSimulatePartner = (mode: 'consume' | 'buy' | 'antojo') => {
    void triggerSuccessHaptic();
    const { nextState, bannerText } = simulatePartnerAction(state, mode);
    commitState(nextState, bannerText);
    showToast(`🔔 ${bannerText}`);
  };

  const handleCopyInvite = async () => {
    void triggerTapHaptic();
    const msg = `🏡 ¡Únete a nuestro inventario compartido en CoDespensa! Código de hogar: ${state.inviteCode}`;
    const res = await shareOrCopyText('Invitación CoDespensa', msg);
    if (res === 'copied') {
      showToast(`Código ${state.inviteCode} copiado para enviar a tu pareja`);
    }
  };

  return (
    <div className="h-full w-full bg-stone-100 dark:bg-slate-950 flex justify-center overflow-hidden">
      <div className="w-full max-w-md h-full bg-stone-50 dark:bg-slate-950 sm:border-x border-stone-200/80 dark:border-slate-800 flex flex-col relative">
        {/* Notificación flotante en vivo */}
        {toastText && (
          <div className="absolute top-16 left-3 right-3 z-40 pointer-events-none flex justify-center">
            <div className="bg-slate-900/95 dark:bg-emerald-600/95 text-white text-xs font-bold px-3.5 py-2.5 rounded-2xl shadow-xl backdrop-blur-xs max-w-full truncate">
              {toastText}
            </div>
          </div>
        )}

        {/* Header Superior con Selector Rápido de Pareja */}
        <header className="safe-top bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-stone-200/80 dark:border-slate-800 px-4 pt-3 pb-2.5 shrink-0 z-20">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-base shadow-xs shrink-0">
                🏡
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-base font-black tracking-tight text-slate-900 dark:text-white leading-none">
                    CoDespensa
                  </h1>
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9px] font-extrabold uppercase">
                    Dúo
                  </span>
                </div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {state.householdName}
                </p>
              </div>
            </div>

            {/* Selector en 1 toque entre los 2 perfiles + botón tema */}
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="flex items-center bg-stone-100 dark:bg-slate-800 p-0.5 rounded-full border border-stone-200 dark:border-slate-700">
                {state.partners.map((partner) => {
                  const active = partner.id === state.activePartnerId;
                  return (
                    <button
                      key={partner.id}
                      type="button"
                      onClick={() => handleSwitchPartner(partner.id)}
                      title={`Cambiar a ${partner.name}`}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold transition ${
                        active
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <span>{partner.avatar}</span>
                      <span className="max-w-[58px] truncate">{partner.name}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  setTheme((t) => (t === 'light' ? 'dark' : 'light'))
                }
                aria-label="Cambiar tema claro u oscuro"
                className="p-2 rounded-full bg-stone-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-stone-200 dark:border-slate-700 active:scale-90 transition"
              >
                {theme === 'light' ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-400" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Contenido Principal Scrollable */}
        <main className="flex-1 overflow-y-auto px-4 pt-3.5">
          {activeTab === 'inventory' && (
            <InventoryView
              state={state}
              onAdjustStock={handleAdjustStock}
              onToggleManualLow={handleToggleManualLow}
              onOpenNewModal={(cat) => {
                setEditingItem(null);
                setModalCategory(cat);
                setModalOpen(true);
              }}
              onOpenEditModal={(item) => {
                setEditingItem(item);
                setModalCategory(item.category);
                setModalOpen(true);
              }}
            />
          )}

          {activeTab === 'shopping' && (
            <ShoppingListView
              state={state}
              onCompleteItem={handleCompleteShoppingItem}
              onAdjustBuyQty={handleAdjustBuyQty}
              onAddExtra={handleAddExtra}
              onRemoveExtra={(id) => commitState(removeExtraShoppingItem(state, id))}
              onUndoPurchase={handleUndoPurchase}
              onClearPurchased={() => commitState(clearPurchasedSession(state))}
              onShareWhatsApp={handleShareWhatsApp}
            />
          )}

          {activeTab === 'couple' && (
            <CoupleHubView
              state={state}
              onSwitchPartner={handleSwitchPartner}
              onUpdatePartner={handleUpdatePartner}
              onUpdateHouseholdName={(name) =>
                commitState({ ...state, householdName: name })
              }
              onSimulatePartner={handleSimulatePartner}
              onCopyInvite={handleCopyInvite}
              onResetDemo={() => {
                const fresh = resetHouseholdToDemo();
                commitState(fresh);
                showToast('Inventario de demostración restaurado');
              }}
            />
          )}
        </main>

        {/* Barra de Navegación Inferior estilo App Móvil */}
        <nav className="safe-bottom bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-stone-200 dark:border-slate-800 px-3 py-1.5 shrink-0 z-20">
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => {
                void triggerTapHaptic();
                setActiveTab('inventory');
              }}
              className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition ${
                activeTab === 'inventory'
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/80 dark:bg-emerald-500/10 font-extrabold'
                  : 'text-slate-500 dark:text-slate-400 font-semibold'
              }`}
            >
              <Package className="w-5 h-5" />
              <span className="text-[11px] mt-0.5">Inventario</span>
            </button>

            <button
              type="button"
              onClick={() => {
                void triggerTapHaptic();
                setActiveTab('shopping');
              }}
              className={`relative flex flex-col items-center justify-center py-1.5 rounded-2xl transition ${
                activeTab === 'shopping'
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/80 dark:bg-emerald-500/10 font-extrabold'
                  : 'text-slate-500 dark:text-slate-400 font-semibold'
              }`}
            >
              <div className="relative">
                <ShoppingCart className="w-5 h-5" />
                {shoppingCount > 0 && (
                  <span className="absolute -top-1.5 -right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                    {shoppingCount}
                  </span>
                )}
              </div>
              <span className="text-[11px] mt-0.5">Compras</span>
            </button>

            <button
              type="button"
              onClick={() => {
                void triggerTapHaptic();
                setActiveTab('couple');
              }}
              className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition ${
                activeTab === 'couple'
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/80 dark:bg-emerald-500/10 font-extrabold'
                  : 'text-slate-500 dark:text-slate-400 font-semibold'
              }`}
            >
              <HeartHandshake className="w-5 h-5" />
              <span className="text-[11px] mt-0.5">Pareja</span>
            </button>
          </div>
        </nav>

        {/* Modal Nuevo / Editar */}
        <ItemModal
          isOpen={modalOpen}
          initialCategory={modalCategory}
          editingItem={editingItem}
          onClose={() => setModalOpen(false)}
          onSaveNew={handleSaveNewItem}
          onUpdateExisting={handleUpdateExistingItem}
          onDeleteExisting={handleDeleteItem}
        />
      </div>
    </div>
  );
};

export default App;
