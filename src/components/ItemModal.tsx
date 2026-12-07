import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { CATEGORIES, UNITS, inferEmojiAndCategory } from '../engine/inventoryEngine.ts';
import type { CategoryId, InventoryItem, UnitType } from '../types/household.ts';

interface ItemModalProps {
  isOpen: boolean;
  initialCategory?: CategoryId;
  editingItem?: InventoryItem | null;
  onClose: () => void;
  onSaveNew: (data: {
    name: string;
    category: CategoryId;
    emoji: string;
    quantity: number;
    minStock: number;
    unit: UnitType;
    note?: string;
  }) => void;
  onUpdateExisting: (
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
  ) => void;
  onDeleteExisting?: (itemId: string) => void;
}

const QUICK_EMOJIS = ['🧀', '🥓', '🥛', '🥚', '🥑', '🍗', '🧊', '🍦', '🍚', '🍝', '🍞', '☕', '🧴', '🧻', '🧼', '🗑️', '🐾', '🍷'];

export const ItemModal: React.FC<ItemModalProps> = ({
  isOpen,
  initialCategory,
  editingItem,
  onClose,
  onSaveNew,
  onUpdateExisting,
  onDeleteExisting,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryId>('refri');
  const [emoji, setEmoji] = useState('🧀');
  const [emojiTouched, setEmojiTouched] = useState(false);
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [minStock, setMinStock] = useState(1);
  const [unit, setUnit] = useState<UnitType>('un.');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingItem) {
      setName(editingItem.name);
      setCategory(editingItem.category);
      setEmoji(editingItem.emoji);
      setEmojiTouched(true);
      setCategoryTouched(true);
      setQuantity(editingItem.quantity);
      setMinStock(editingItem.minStock);
      setUnit(editingItem.unit);
      setNote(editingItem.note ?? '');
    } else {
      const startCat = initialCategory ?? 'refri';
      const catMeta = CATEGORIES.find((c) => c.id === startCat);
      setName('');
      setCategory(startCat);
      setEmoji(catMeta?.emoji ?? '📦');
      setEmojiTouched(false);
      setCategoryTouched(Boolean(initialCategory));
      setQuantity(1);
      setMinStock(1);
      setUnit('un.');
      setNote('');
    }
  }, [isOpen, editingItem, initialCategory]);

  if (!isOpen) return null;

  const handleNameChange = (val: string) => {
    setName(val);
    if (val.trim().length >= 2) {
      const inferred = inferEmojiAndCategory(
        val,
        categoryTouched ? category : undefined
      );
      if (!categoryTouched) setCategory(inferred.category);
      if (!emojiTouched) setEmoji(inferred.emoji);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingItem) {
      onUpdateExisting(
        editingItem.id,
        {
          name: name.trim(),
          category,
          emoji,
          minStock,
          unit,
          note: note.trim() || undefined,
        },
        quantity
      );
    } else {
      onSaveNew({
        name: name.trim(),
        category,
        emoji,
        quantity,
        minStock,
        unit,
        note: note.trim() || undefined,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-stone-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-stone-100 dark:border-slate-800">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {editingItem ? 'Editar producto de casa' : 'Nuevo producto en casa'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full text-slate-500 hover:bg-stone-100 dark:hover:bg-slate-800"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Nombre e ícono */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              Producto
            </label>
            <div className="flex gap-2">
              <div className="w-12 h-12 rounded-2xl bg-stone-100 dark:bg-slate-800 flex items-center justify-center text-2xl shrink-0 border border-stone-200 dark:border-slate-700">
                {emoji}
              </div>
              <input
                type="text"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Ej: Queso gauda, Lavalozas, Choclo..."
                autoFocus={!editingItem}
                className="flex-1 rounded-2xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                required
              />
            </div>

            {/* Selector rápido de emoji */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-2.5 pb-0.5">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => {
                    setEmoji(em);
                    setEmojiTouched(true);
                  }}
                  className={`w-8 h-8 rounded-xl text-base flex items-center justify-center shrink-0 transition ${
                    emoji === em
                      ? 'bg-emerald-100 dark:bg-emerald-500/25 ring-2 ring-emerald-500'
                      : 'bg-stone-100 dark:bg-slate-800 hover:bg-stone-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          {/* Categoría */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
              ¿Dónde va guardado?
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(cat.id);
                      setCategoryTouched(true);
                    }}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-2xl text-left text-xs font-semibold border transition ${
                      active
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-stone-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-stone-200 dark:border-slate-700'
                    }`}
                  >
                    <span className="text-base">{cat.emoji}</span>
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stock actual y mínimo */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700">
              <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Hay ahora en casa
              </span>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(0, q - 1))}
                  className="w-9 h-9 rounded-xl bg-white dark:bg-slate-700 border border-stone-200 dark:border-slate-600 font-bold text-lg text-slate-700 dark:text-white active:scale-95"
                >
                  −
                </button>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-9 h-9 rounded-xl bg-emerald-600 text-white font-bold text-lg active:scale-95"
                >
                  +
                </button>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-stone-50 dark:bg-slate-800/60 border border-stone-200 dark:border-slate-700">
              <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Stock mínimo ideal
              </span>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setMinStock((m) => Math.max(1, m - 1))}
                  className="w-9 h-9 rounded-xl bg-white dark:bg-slate-700 border border-stone-200 dark:border-slate-600 font-bold text-lg text-slate-700 dark:text-white active:scale-95"
                >
                  −
                </button>
                <span className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                  {minStock}
                </span>
                <button
                  type="button"
                  onClick={() => setMinStock((m) => m + 1)}
                  className="w-9 h-9 rounded-xl bg-white dark:bg-slate-700 border border-stone-200 dark:border-slate-600 font-bold text-lg text-slate-700 dark:text-white active:scale-95"
                >
                  +
                </button>
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 -mt-2">
            {quantity < minStock
              ? `⚡ Como hay menos de ${minStock}, aparecerá automáticamente en la Lista de Compras.`
              : `✅ Cuando descuenten y quede menos de ${minStock}, pasará solo a la Lista de Compras.`}
          </p>

          {/* Unidad y nota */}
          <div className="grid grid-cols-5 gap-2">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Unidad
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as UnitType)}
                className="w-full rounded-2xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 px-3 py-2.5 text-sm font-medium text-slate-900 dark:text-white"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-3">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Nota (opcional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ej: Sin lactosa, laminado..."
                className="w-full rounded-2xl border border-stone-200 dark:border-slate-700 bg-stone-50 dark:bg-slate-800 px-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400"
              />
            </div>
          </div>

          {/* Botones */}
          <div className="flex items-center gap-2 pt-2">
            {editingItem && onDeleteExisting && (
              <button
                type="button"
                onClick={() => {
                  onDeleteExisting(editingItem.id);
                  onClose();
                }}
                className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 active:scale-95"
                title="Eliminar producto"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-md shadow-emerald-600/20 active:scale-[0.99] transition"
            >
              {editingItem ? 'Guardar cambios' : 'Agregar al inventario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
