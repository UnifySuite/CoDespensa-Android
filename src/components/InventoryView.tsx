import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Pencil, Plus, Search, ShoppingCart } from 'lucide-react';
import {
  CATEGORIES,
  getPartnerById,
  getStockStatus,
  needsRestock,
} from '../engine/inventoryEngine.ts';
import type { CategoryId, HouseholdState, InventoryItem } from '../types/household.ts';

interface InventoryViewProps {
  state: HouseholdState;
  onAdjustStock: (itemId: string, delta: number) => void;
  onToggleManualLow: (itemId: string) => void;
  onOpenNewModal: (category?: CategoryId) => void;
  onOpenEditModal: (item: InventoryItem) => void;
}

function formatRelativeTime(timestamp: number): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (diffMin < 1) return ' recién';
  if (diffMin < 60) return `hace ${diffMin}m`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `hace ${diffHours}h`;
  return `hace ${Math.floor(diffHours / 24)}d`;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  state,
  onAdjustStock,
  onToggleManualLow,
  onOpenNewModal,
  onOpenEditModal,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ok' | 'missing'>('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const total = state.items.length;
    const missing = state.items.filter(needsRestock).length;
    const ok = total - missing;
    return { total, ok, missing };
  }, [state.items]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, { total: number; missing: number }> = {};
    for (const cat of CATEGORIES) {
      const catItems = state.items.filter((i) => i.category === cat.id);
      map[cat.id] = {
        total: catItems.length,
        missing: catItems.filter(needsRestock).length,
      };
    }
    return map;
  }, [state.items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.items.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (statusFilter === 'missing' && !needsRestock(item)) return false;
      if (statusFilter === 'ok' && needsRestock(item)) return false;
      if (q && !item.name.toLowerCase().includes(q) && !(item.note ?? '').toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [state.items, selectedCategory, statusFilter, query]);

  const groupedSections = useMemo(() => {
    const targetCats =
      selectedCategory === 'all'
        ? CATEGORIES
        : CATEGORIES.filter((c) => c.id === selectedCategory);

    return targetCats
      .map((cat) => ({
        category: cat,
        items: filteredItems.filter((i) => i.category === cat.id),
      }))
      .filter((section) => section.items.length > 0);
  }, [filteredItems, selectedCategory]);

  return (
    <div className="space-y-3.5 pb-24">
      {/* Resumen superior de estado */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`p-2.5 rounded-2xl border text-left transition ${
            statusFilter === 'all'
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-stone-200 dark:border-slate-800'
          }`}
        >
          <span className="block text-[11px] font-medium opacity-80">Todo en lista</span>
          <span className="text-lg font-extrabold">{counts.total}</span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'ok' ? 'all' : 'ok')}
          className={`p-2.5 rounded-2xl border text-left transition ${
            statusFilter === 'ok'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-stone-200 dark:border-slate-800'
          }`}
        >
          <span className="flex items-center gap-1 text-[11px] font-medium opacity-85">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            Hay en casa
          </span>
          <span className="text-lg font-extrabold">{counts.ok}</span>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'missing' ? 'all' : 'missing')}
          className={`p-2.5 rounded-2xl border text-left transition ${
            statusFilter === 'missing'
              ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-stone-200 dark:border-slate-800'
          }`}
        >
          <span className="flex items-center gap-1 text-[11px] font-medium opacity-85">
            <AlertCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            Por reponer
          </span>
          <span className="text-lg font-extrabold">{counts.missing}</span>
        </button>
      </div>

      {/* Buscador + Botón nuevo */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar queso, lavalozas, arroz..."
            className="w-full pl-9 pr-3 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-stone-200 dark:border-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <button
          type="button"
          onClick={() =>
            onOpenNewModal(selectedCategory === 'all' ? undefined : selectedCategory)
          }
          className="px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center gap-1.5 shadow-sm shadow-emerald-600/20 active:scale-95 transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Nuevo</span>
        </button>
      </div>

      {/* Filtros por zona de la casa */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1 pb-0.5">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition ${
            selectedCategory === 'all'
              ? 'bg-emerald-600 text-white border-emerald-600'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-stone-200 dark:border-slate-800'
          }`}
        >
          Todos ({state.items.length})
        </button>
        {CATEGORIES.map((cat) => {
          const stat = categoryCounts[cat.id] ?? { total: 0, missing: 0 };
          if (stat.total === 0 && cat.id === 'otros') return null;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(active ? 'all' : cat.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border flex items-center gap-1.5 transition ${
                active
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-stone-200 dark:border-slate-800'
              }`}
            >
              <span>{cat.emoji}</span>
              <span>{cat.shortLabel}</span>
              {stat.missing > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-extrabold ${
                    active
                      ? 'bg-white/25 text-white'
                      : 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300'
                  }`}
                >
                  {stat.missing}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Listado agrupado por sección de la casa */}
      {groupedSections.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-stone-200 dark:border-slate-800 p-8 text-center space-y-2">
          <div className="text-3xl">🏡</div>
          <p className="font-bold text-slate-800 dark:text-slate-100 text-sm">
            No encontramos productos con ese filtro
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Prueba otra categoría o agrega un producto nuevo al inventario de la casa.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedSections.map(({ category, items }) => (
            <section key={category.id} className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{category.emoji}</span>
                  <div>
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                      {category.label}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenNewModal(category.id)}
                  className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  + Agregar aquí
                </button>
              </div>

              <div className="space-y-2">
                {items.map((item) => {
                  const status = getStockStatus(item);
                  const lastActor = getPartnerById(state, item.updatedBy);
                  const inCart = needsRestock(item);

                  return (
                    <div
                      key={item.id}
                      className={`rounded-2xl bg-white dark:bg-slate-900 border p-3 transition ${
                        status === 'out'
                          ? 'border-rose-200 dark:border-rose-500/35 bg-rose-50/40 dark:bg-rose-950/15'
                          : status === 'low'
                            ? 'border-amber-200 dark:border-amber-500/35'
                            : 'border-stone-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2.5">
                        {/* Info izquierda */}
                        <button
                          type="button"
                          onClick={() => onOpenEditModal(item)}
                          className="flex items-start gap-2.5 text-left min-w-0 flex-1 group"
                        >
                          <div className="w-11 h-11 rounded-2xl bg-stone-100 dark:bg-slate-800 flex items-center justify-center text-2xl shrink-0">
                            {item.emoji}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="font-bold text-sm text-slate-900 dark:text-white truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                                {item.name}
                              </p>
                              <Pencil className="w-3 h-3 text-slate-300 dark:text-slate-600 shrink-0" />
                            </div>

                            {item.note && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {item.note}
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {status === 'out' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300">
                                  Agotado · En Compras
                                </span>
                              )}
                              {status === 'low' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                                  {item.manualNeeded && item.quantity >= item.minStock
                                    ? 'Queda poquito · En Compras'
                                    : `Stock bajo (${item.quantity}/${item.minStock}) · En Compras`}
                                </span>
                              )}
                              {status === 'ok' && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                                  Mín. {item.minStock} {item.unit}
                                </span>
                              )}
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">
                                {lastActor.avatar} {lastActor.name} · {formatRelativeTime(item.updatedAt)}
                              </span>
                            </div>
                          </div>
                        </button>

                        {/* Controles +/- táctiles para descontar o sumar rápido */}
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <div className="flex items-center gap-1.5 bg-stone-100 dark:bg-slate-800 p-1 rounded-2xl border border-stone-200/80 dark:border-slate-700">
                            <button
                              type="button"
                              onClick={() => onAdjustStock(item.id, -1)}
                              disabled={item.quantity <= 0}
                              aria-label={`Descontar ${item.name}`}
                              className="w-8 h-8 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-white font-extrabold text-base shadow-2xs disabled:opacity-35 active:scale-90 transition flex items-center justify-center"
                            >
                              −
                            </button>
                            <div className="min-w-[44px] text-center px-0.5">
                              <span
                                className={`block text-sm font-black leading-none ${
                                  status === 'out'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-slate-900 dark:text-white'
                                }`}
                              >
                                {item.quantity}
                              </span>
                              <span className="block text-[9px] font-semibold text-slate-500 dark:text-slate-400">
                                {item.unit}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onAdjustStock(item.id, 1)}
                              aria-label={`Agregar ${item.name}`}
                              className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-extrabold text-base shadow-2xs active:scale-90 transition flex items-center justify-center"
                            >
                              +
                            </button>
                          </div>

                          {/* Botón "Queda poquito" cuando todavía queda stock pero quieren anotarlo al súper */}
                          {item.quantity >= item.minStock && (
                            <button
                              type="button"
                              onClick={() => onToggleManualLow(item.id)}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold transition ${
                                inCart
                                  ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                  : 'text-slate-500 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <ShoppingCart className="w-3 h-3" />
                              <span>{inCart ? 'En lista súper' : 'Queda poquito'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
