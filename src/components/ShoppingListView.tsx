import React, { useMemo, useState } from 'react';
import {
  Check,
  PackagePlus,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CATEGORIES,
  buildShoppingList,
  getPartnerById,
  inferEmojiAndCategory,
} from '../engine/inventoryEngine.ts';
import type { CategoryId, HouseholdState } from '../types/household.ts';

interface ShoppingListViewProps {
  state: HouseholdState;
  onCompleteItem: (sourceType: 'inventory' | 'extra', id: string) => void;
  onAdjustBuyQty: (sourceType: 'inventory' | 'extra', id: string, nextQty: number) => void;
  onAddExtra: (input: {
    name: string;
    category?: CategoryId;
    saveToInventory: boolean;
  }) => void;
  onRemoveExtra: (extraId: string) => void;
  onUndoPurchase: (purchaseId: string) => void;
  onClearPurchased: () => void;
  onShareWhatsApp: () => void;
}

export const ShoppingListView: React.FC<ShoppingListViewProps> = ({
  state,
  onCompleteItem,
  onAdjustBuyQty,
  onAddExtra,
  onRemoveExtra,
  onUndoPurchase,
  onClearPurchased,
  onShareWhatsApp,
}) => {
  const [extraName, setExtraName] = useState('');
  const [saveToInventory, setSaveToInventory] = useState(false);
  const [overrideCat, setOverrideCat] = useState<CategoryId | undefined>(undefined);

  const shoppingList = useMemo(() => buildShoppingList(state), [state]);

  const previewMeta = useMemo(() => {
    if (!extraName.trim()) return null;
    return inferEmojiAndCategory(extraName, overrideCat);
  }, [extraName, overrideCat]);

  const groupedByAisle = useMemo(() => {
    return CATEGORIES.map((cat) => ({
      category: cat,
      entries: shoppingList.filter((item) => item.category === cat.id),
    })).filter((g) => g.entries.length > 0);
  }, [shoppingList]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extraName.trim()) return;
    onAddExtra({
      name: extraName.trim(),
      category: overrideCat,
      saveToInventory,
    });
    setExtraName('');
    setOverrideCat(undefined);
  };

  const activePartner = getPartnerById(state, state.activePartnerId);

  return (
    <div className="space-y-4 pb-24">
      {/* Agregar antojo o extra rápido */}
      <form
        onSubmit={handleQuickAdd}
        className="rounded-3xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 p-3.5 shadow-2xs space-y-2.5"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Sumar antojo o extra a la lista
          </span>
          <span className="text-[11px] text-slate-400">
            Como {activePartner.avatar} {activePartner.name}
          </span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={extraName}
            onChange={(e) => setExtraName(e.target.value)}
            placeholder="Ej: Helado, paltas, vino, esponjas..."
            className="flex-1 rounded-2xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="submit"
            disabled={!extraName.trim()}
            className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-sm transition active:scale-95"
          >
            Sumar
          </button>
        </div>

        {extraName.trim().length > 0 && (
          <div className="space-y-2 pt-0.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setSaveToInventory((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold border transition ${
                  saveToInventory
                    ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40'
                    : 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-500/30'
                }`}
              >
                <PackagePlus className="w-3.5 h-3.5" />
                <span>
                  {saveToInventory
                    ? 'Guardar también fijo en Inventario'
                    : 'Solo por esta compra (antojo / extra)'}
                </span>
              </button>

              {previewMeta && (
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Pasillo: {previewMeta.emoji}{' '}
                  {CATEGORIES.find((c) => c.id === previewMeta.category)?.shortLabel}
                </span>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
              {CATEGORIES.map((cat) => {
                const selected = (overrideCat ?? previewMeta?.category) === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setOverrideCat(cat.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap border ${
                      selected
                        ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                        : 'bg-stone-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-stone-200 dark:border-slate-700'
                    }`}
                  >
                    {cat.emoji} {cat.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </form>

      {/* Cabecera de modo supermercado + WhatsApp */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Por comprar ({shoppingList.length})
          </h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Al marcar comprado, el inventario de la casa se repone solo
          </p>
        </div>

        <button
          type="button"
          onClick={onShareWhatsApp}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-xs font-bold active:scale-95 transition shrink-0"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>WhatsApp</span>
        </button>
      </div>

      {/* Lista por pasillos */}
      {groupedByAisle.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 p-8 text-center space-y-2">
          <div className="text-4xl">🎉</div>
          <p className="font-extrabold text-slate-900 dark:text-white text-base">
            ¡La casa está completamente al día!
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
            Cuando tú o tu pareja descuenten productos en el Inventario, aparecerán aquí automáticamente.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByAisle.map(({ category, entries }) => (
            <section key={category.id} className="space-y-2">
              <div className="flex items-center gap-2 px-1">
                <span className="text-base">{category.emoji}</span>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  {category.label} ({entries.length})
                </h3>
              </div>

              <div className="space-y-2">
                {entries.map((entry) => {
                  const requester = getPartnerById(state, entry.requestedBy);

                  return (
                    <div
                      key={entry.key}
                      className="rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2.5 shadow-2xs"
                    >
                      {/* Botón circular para marcar comprado */}
                      <button
                        type="button"
                        onClick={() => onCompleteItem(entry.sourceType, entry.id)}
                        aria-label={`Marcar ${entry.name} como comprado`}
                        className="w-9 h-9 rounded-full border-2 border-emerald-500 bg-emerald-50/60 dark:bg-emerald-500/10 hover:bg-emerald-500 hover:text-white text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 active:scale-90 transition group"
                      >
                        <Check className="w-4 h-4 opacity-70 group-hover:opacity-100" />
                      </button>

                      {/* Info del producto */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-lg leading-none">{entry.emoji}</span>
                          <p className="font-bold text-sm text-slate-900 dark:text-white truncate">
                            {entry.name}
                          </p>
                        </div>

                        {entry.note && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {entry.note}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              entry.isUrgentOut
                                ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300'
                                : entry.sourceType === 'extra'
                                  ? 'bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300'
                                  : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {entry.reasonLabel}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {requester.avatar} {requester.name}
                          </span>
                        </div>
                      </div>

                      {/* Cantidad a comprar en el súper */}
                      <div className="flex items-center gap-1 shrink-0">
                        <div className="flex items-center gap-1 bg-stone-100 dark:bg-slate-800 p-1 rounded-xl border border-stone-200 dark:border-slate-700">
                          <button
                            type="button"
                            onClick={() =>
                              onAdjustBuyQty(
                                entry.sourceType,
                                entry.id,
                                Math.max(1, entry.buyQuantity - 1)
                              )
                            }
                            disabled={entry.buyQuantity <= 1}
                            className="w-6 h-6 rounded-lg bg-white dark:bg-slate-900 text-xs font-bold disabled:opacity-35"
                          >
                            −
                          </button>
                          <span className="px-1.5 text-xs font-extrabold text-slate-900 dark:text-white whitespace-nowrap">
                            {entry.buyQuantity} {entry.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onAdjustBuyQty(
                                entry.sourceType,
                                entry.id,
                                entry.buyQuantity + 1
                              )
                            }
                            className="w-6 h-6 rounded-lg bg-white dark:bg-slate-900 text-xs font-bold"
                          >
                            +
                          </button>
                        </div>

                        {entry.sourceType === 'extra' && (
                          <button
                            type="button"
                            onClick={() => onRemoveExtra(entry.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-500"
                            aria-label="Quitar extra"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Canasta comprada en esta vuelta (con opción de Deshacer) */}
      {state.purchasedSession.length > 0 && (
        <section className="rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-500/30 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
              ✅ En el carro / Comprados hoy ({state.purchasedSession.length})
            </span>
            <button
              type="button"
              onClick={onClearPurchased}
              className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              Limpiar historial carro
            </button>
          </div>

          <div className="space-y-1.5">
            {state.purchasedSession.map((rec) => {
              const buyer = getPartnerById(state, rec.boughtBy);
              return (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-2 bg-white/80 dark:bg-slate-900/80 rounded-2xl px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-semibold text-slate-700 dark:text-slate-200 line-through">
                      {rec.emoji} {rec.name}
                    </span>
                    <span className="ml-1.5 text-[11px] text-emerald-700 dark:text-emerald-400 font-bold">
                      +{rec.quantityBought} {rec.unit}{' '}
                      {rec.sourceType === 'inventory' ? 'repuesto' : 'extra'}
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      Comprado por {buyer.avatar} {buyer.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUndoPurchase(rec.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-stone-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[11px] hover:bg-stone-200"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Deshacer</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
