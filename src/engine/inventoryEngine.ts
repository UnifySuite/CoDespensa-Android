import type {
  ActivityEntry,
  ActivityType,
  CategoryId,
  CategoryMeta,
  ExtraShoppingItem,
  HouseholdState,
  InventoryItem,
  PartnerProfile,
  PurchasedSessionEntry,
  ShoppingListEntry,
  UnitType,
} from '../types/household.ts';

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'refri',
    label: 'Refri y Fiambrería',
    shortLabel: 'Refri',
    emoji: '🧀',
    description: 'Jamón, queso, lácteos, huevos y frescos',
  },
  {
    id: 'congelados',
    label: 'Congelados',
    shortLabel: 'Congelados',
    emoji: '🧊',
    description: 'Carnes, verduras congeladas, hielo y helados',
  },
  {
    id: 'despensa',
    label: 'Despensa',
    shortLabel: 'Despensa',
    emoji: '🍝',
    description: 'Abarrotes, arroz, pastas, café, pan y conservas',
  },
  {
    id: 'aseo',
    label: 'Útiles de Aseo',
    shortLabel: 'Aseo',
    emoji: '🧴',
    description: 'Limpieza de casa, lavalozas, ropa y baño',
  },
  {
    id: 'otros',
    label: 'Otros y Hogar',
    shortLabel: 'Otros',
    emoji: '🏡',
    description: 'Mascotas, farmacia, antojos y varios',
  },
];

export const UNITS: UnitType[] = ['un.', 'pack', 'kg', 'g', 'L', 'bolsa', 'caja', 'frasco'];

const KEYWORD_RULES: Array<{
  keywords: string[];
  category: CategoryId;
  emoji: string;
}> = [
  { keywords: ['jamon', 'jamón', 'pavo', 'salame', 'cecina'], category: 'refri', emoji: '🥓' },
  { keywords: ['queso', 'gauda', 'mantecoso', 'quesillo', 'cheddar'], category: 'refri', emoji: '🧀' },
  { keywords: ['leche', 'yogur', 'yogurt'], category: 'refri', emoji: '🥛' },
  { keywords: ['huevo', 'huevos'], category: 'refri', emoji: '🥚' },
  { keywords: ['mantequilla', 'margarina'], category: 'refri', emoji: '🧈' },
  { keywords: ['palta', 'paltas'], category: 'refri', emoji: '🥑' },
  { keywords: ['tomate', 'lechuga', 'verdura', 'zanahoria', 'limon', 'limón'], category: 'refri', emoji: '🥗' },
  { keywords: ['jugo', 'bebida', 'cerveza'], category: 'refri', emoji: '🧃' },
  { keywords: ['helado', 'postre helado'], category: 'congelados', emoji: '🍦' },
  { keywords: ['hielo'], category: 'congelados', emoji: '🧊' },
  { keywords: ['pollo', 'pechuga', 'carne', 'vacuno', 'pescado', 'salmon', 'salmón'], category: 'congelados', emoji: '🍗' },
  { keywords: ['hamburguesa', 'nugget', 'vienesa', 'papas congeladas'], category: 'congelados', emoji: '🍔' },
  { keywords: ['choclo', 'arvejas', 'primavera', 'congelad'], category: 'congelados', emoji: '🌽' },
  { keywords: ['arroz'], category: 'despensa', emoji: '🍚' },
  { keywords: ['fideos', 'tallarines', 'pasta', 'espagueti'], category: 'despensa', emoji: '🍝' },
  { keywords: ['pan', 'molde', 'marraqueta', 'hallulla', 'tortilla'], category: 'despensa', emoji: '🍞' },
  { keywords: ['cafe', 'café', 'te', 'té', 'mate'], category: 'despensa', emoji: '☕' },
  { keywords: ['aceite', 'vinagre', 'sal', 'azucar', 'azúcar', 'harina'], category: 'despensa', emoji: '🫒' },
  { keywords: ['atun', 'atún', 'salsa', 'conserva', 'porotos', 'lentejas'], category: 'despensa', emoji: '🥫' },
  { keywords: ['galleta', 'chocolate', 'papas fritas', 'snack', 'cereal'], category: 'despensa', emoji: '🍪' },
  { keywords: ['vino', 'pisco', 'espumante'], category: 'despensa', emoji: '🍷' },
  { keywords: ['papel', 'confort', 'higienico', 'higiénico', 'toalla nova', 'servilleta'], category: 'aseo', emoji: '🧻' },
  { keywords: ['lavaloza', 'detergente', 'suavizante', 'jabon', 'jabón', 'shampoo'], category: 'aseo', emoji: '🧴' },
  { keywords: ['cloro', 'desinfectante', 'limpiapiso', 'antigrasa', 'cif'], category: 'aseo', emoji: '🧼' },
  { keywords: ['esponja', 'paño', 'escoba', 'trapero'], category: 'aseo', emoji: '🧽' },
  { keywords: ['bolsa', 'basura'], category: 'aseo', emoji: '🗑️' },
  { keywords: ['pasta de dientes', 'dental', 'cepillo', 'desodorante'], category: 'aseo', emoji: '🪥' },
  { keywords: ['perro', 'gato', 'mascota', 'arena'], category: 'otros', emoji: '🐾' },
];

export function inferEmojiAndCategory(name: string, fallbackCategory?: CategoryId): {
  category: CategoryId;
  emoji: string;
} {
  const normalized = name.trim().toLowerCase();
  const words = normalized.split(/[^a-záéíóúñü0-9]+/).filter(Boolean);

  for (const rule of KEYWORD_RULES) {
    const matched = rule.keywords.some((kw) => {
      if (kw.includes(' ')) {
        return normalized.includes(kw);
      }
      if (kw.length <= 4) {
        return words.some((w) => w === kw || w === `${kw}s`);
      }
      return words.some((w) => w.startsWith(kw));
    });

    if (matched) {
      return {
        category: fallbackCategory ?? rule.category,
        emoji: rule.emoji,
      };
    }
  }
  const cat = fallbackCategory ?? 'despensa';
  const meta = CATEGORIES.find((c) => c.id === cat);
  return {
    category: cat,
    emoji: meta?.emoji ?? '📦',
  };
}

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getPartnerById(state: HouseholdState, partnerId: string): PartnerProfile {
  return state.partners.find((p) => p.id === partnerId) ?? state.partners[0];
}

export function getStockStatus(item: InventoryItem): 'out' | 'low' | 'ok' {
  if (item.quantity <= 0) return 'out';
  if (item.quantity < item.minStock || item.manualNeeded) return 'low';
  return 'ok';
}

export function needsRestock(item: InventoryItem): boolean {
  return item.quantity < item.minStock || item.manualNeeded;
}

export function getSuggestedBuyQty(item: InventoryItem): number {
  if (item.customBuyQty && item.customBuyQty > 0) {
    return item.customBuyQty;
  }
  return Math.max(1, item.minStock - item.quantity);
}

function prependActivity(
  activities: ActivityEntry[],
  actor: PartnerProfile,
  type: ActivityType,
  emoji: string,
  message: string,
  now = Date.now()
): ActivityEntry[] {
  const entry: ActivityEntry = {
    id: makeId('act'),
    actorId: actor.id,
    actorName: actor.name,
    actorAvatar: actor.avatar,
    type,
    emoji,
    message,
    createdAt: now,
  };
  return [entry, ...activities].slice(0, 45);
}

export function adjustItemStock(
  state: HouseholdState,
  itemId: string,
  delta: number,
  actorId = state.activePartnerId,
  now = Date.now()
): HouseholdState {
  const actor = getPartnerById(state, actorId);
  const target = state.items.find((i) => i.id === itemId);
  if (!target || delta === 0) return state;

  const newQty = Math.max(0, Number((target.quantity + delta).toFixed(2)));
  if (newQty === target.quantity) return state;

  const wasNeeding = needsRestock(target);
  const clearManual = delta > 0 && newQty >= target.minStock ? false : target.manualNeeded;

  const updatedItem: InventoryItem = {
    ...target,
    quantity: newQty,
    manualNeeded: clearManual,
    customBuyQty: delta > 0 && newQty >= target.minStock ? undefined : target.customBuyQty,
    updatedBy: actor.id,
    updatedAt: now,
  };

  const nowNeeding = needsRestock(updatedItem);
  let msg = '';
  if (delta < 0) {
    const amount = Math.abs(delta);
    if (newQty === 0) {
      msg = `descontó ${amount} ${target.unit} de ${target.name} (se acabó → pasó a Compras)`;
    } else if (!wasNeeding && nowNeeding) {
      msg = `descontó ${amount} ${target.unit} de ${target.name} (stock bajo → pasó a Compras)`;
    } else {
      msg = `descontó ${amount} ${target.unit} de ${target.name} (quedan ${newQty})`;
    }
  } else {
    msg = `agregó +${delta} ${target.unit} de ${target.name} en casa (hay ${newQty})`;
  }

  return {
    ...state,
    items: state.items.map((i) => (i.id === itemId ? updatedItem : i)),
    activities: prependActivity(
      state.activities,
      actor,
      delta < 0 ? 'consume' : 'restock',
      target.emoji,
      msg,
      now
    ),
  };
}

export function toggleItemManualNeeded(
  state: HouseholdState,
  itemId: string,
  actorId = state.activePartnerId,
  now = Date.now()
): HouseholdState {
  const actor = getPartnerById(state, actorId);
  const target = state.items.find((i) => i.id === itemId);
  if (!target) return state;

  const nextManual = !target.manualNeeded;
  const updated: InventoryItem = {
    ...target,
    manualNeeded: nextManual,
    updatedBy: actor.id,
    updatedAt: now,
  };

  const msg = nextManual
    ? `marcó "${target.name}" como queda poquito (enviado a Compras)`
    : `quitó la alerta manual de "${target.name}"`;

  return {
    ...state,
    items: state.items.map((i) => (i.id === itemId ? updated : i)),
    activities: prependActivity(state.activities, actor, 'flag_low', target.emoji, msg, now),
  };
}

export function setShoppingBuyQuantity(
  state: HouseholdState,
  sourceType: 'inventory' | 'extra',
  id: string,
  buyQty: number
): HouseholdState {
  const clamped = Math.max(1, Math.round(buyQty));
  if (sourceType === 'inventory') {
    return {
      ...state,
      items: state.items.map((item) =>
        item.id === id ? { ...item, customBuyQty: clamped } : item
      ),
    };
  }
  return {
    ...state,
    extras: state.extras.map((extra) =>
      extra.id === id ? { ...extra, quantity: clamped } : extra
    ),
  };
}

export function addInventoryItem(
  state: HouseholdState,
  input: {
    name: string;
    category?: CategoryId;
    emoji?: string;
    quantity: number;
    minStock: number;
    unit?: UnitType;
    note?: string;
  },
  actorId = state.activePartnerId,
  now = Date.now()
): HouseholdState {
  const trimmed = input.name.trim();
  if (!trimmed) return state;

  const actor = getPartnerById(state, actorId);
  const inferred = inferEmojiAndCategory(trimmed, input.category);
  const newItem: InventoryItem = {
    id: makeId('item'),
    name: trimmed,
    emoji: input.emoji?.trim() || inferred.emoji,
    category: input.category ?? inferred.category,
    quantity: Math.max(0, input.quantity),
    minStock: Math.max(1, input.minStock),
    unit: input.unit ?? 'un.',
    manualNeeded: false,
    note: input.note?.trim() || undefined,
    updatedBy: actor.id,
    updatedAt: now,
  };

  const msg =
    newItem.quantity < newItem.minStock
      ? `sumó "${newItem.name}" sin stock suficiente (agregado a Compras)`
      : `sumó "${newItem.name}" al inventario (${newItem.quantity} ${newItem.unit})`;

  return {
    ...state,
    items: [newItem, ...state.items],
    activities: prependActivity(state.activities, actor, 'add_item', newItem.emoji, msg, now),
  };
}

export function updateInventoryItemDetails(
  state: HouseholdState,
  itemId: string,
  patch: Partial<Pick<InventoryItem, 'name' | 'emoji' | 'category' | 'minStock' | 'unit' | 'note'>>,
  actorId = state.activePartnerId,
  now = Date.now()
): HouseholdState {
  return {
    ...state,
    items: state.items.map((item) =>
      item.id === itemId
        ? {
            ...item,
            ...patch,
            minStock: patch.minStock !== undefined ? Math.max(1, patch.minStock) : item.minStock,
            updatedBy: actorId,
            updatedAt: now,
          }
        : item
    ),
  };
}

export function removeInventoryItem(state: HouseholdState, itemId: string): HouseholdState {
  return {
    ...state,
    items: state.items.filter((i) => i.id !== itemId),
  };
}

export function addExtraShoppingItem(
  state: HouseholdState,
  input: {
    name: string;
    quantity?: number;
    unit?: UnitType;
    category?: CategoryId;
    note?: string;
    saveToInventory?: boolean;
    minStockIfSaved?: number;
  },
  actorId = state.activePartnerId,
  now = Date.now()
): HouseholdState {
  const trimmed = input.name.trim();
  if (!trimmed) return state;

  if (input.saveToInventory) {
    return addInventoryItem(
      state,
      {
        name: trimmed,
        category: input.category,
        quantity: 0,
        minStock: input.minStockIfSaved ?? Math.max(1, input.quantity ?? 1),
        unit: input.unit ?? 'un.',
        note: input.note,
      },
      actorId,
      now
    );
  }

  const actor = getPartnerById(state, actorId);
  const inferred = inferEmojiAndCategory(trimmed, input.category ?? 'otros');
  const extra: ExtraShoppingItem = {
    id: makeId('extra'),
    name: trimmed,
    emoji: inferred.emoji,
    category: input.category ?? inferred.category,
    quantity: Math.max(1, input.quantity ?? 1),
    unit: input.unit ?? 'un.',
    note: input.note?.trim() || undefined,
    addedBy: actor.id,
    addedAt: now,
  };

  return {
    ...state,
    extras: [extra, ...state.extras],
    activities: prependActivity(
      state.activities,
      actor,
      'add_extra',
      extra.emoji,
      `anotó extra en la lista: ${extra.name} (${extra.quantity} ${extra.unit})`,
      now
    ),
  };
}

export function removeExtraShoppingItem(state: HouseholdState, extraId: string): HouseholdState {
  return {
    ...state,
    extras: state.extras.filter((e) => e.id !== extraId),
  };
}

export function buildShoppingList(state: HouseholdState): ShoppingListEntry[] {
  const fromInventory: ShoppingListEntry[] = state.items
    .filter(needsRestock)
    .map((item) => {
      const buyQuantity = getSuggestedBuyQty(item);
      const isUrgentOut = item.quantity <= 0;
      const reasonLabel = isUrgentOut
        ? 'Agotado en casa'
        : item.manualNeeded && item.quantity >= item.minStock
          ? `Queda poquito (hay ${item.quantity})`
          : `Quedan ${item.quantity} de ${item.minStock} mín.`;

      return {
        key: `inv_${item.id}`,
        sourceType: 'inventory',
        id: item.id,
        name: item.name,
        emoji: item.emoji,
        category: item.category,
        buyQuantity,
        currentStock: item.quantity,
        minStock: item.minStock,
        unit: item.unit,
        note: item.note,
        isUrgentOut,
        reasonLabel,
        requestedBy: item.updatedBy,
      };
    });

  const fromExtras: ShoppingListEntry[] = state.extras.map((extra) => ({
    key: `ext_${extra.id}`,
    sourceType: 'extra',
    id: extra.id,
    name: extra.name,
    emoji: extra.emoji,
    category: extra.category,
    buyQuantity: extra.quantity,
    currentStock: 0,
    minStock: 0,
    unit: extra.unit,
    note: extra.note,
    isUrgentOut: false,
    reasonLabel: 'Extra / Antojo',
    requestedBy: extra.addedBy,
  }));

  return [...fromInventory, ...fromExtras].sort((a, b) => {
    if (a.isUrgentOut !== b.isUrgentOut) return a.isUrgentOut ? -1 : 1;
    return a.name.localeCompare(b.name, 'es');
  });
}

export function completeShoppingEntry(
  state: HouseholdState,
  sourceType: 'inventory' | 'extra',
  id: string,
  actorId = state.activePartnerId,
  now = Date.now()
): HouseholdState {
  const actor = getPartnerById(state, actorId);

  if (sourceType === 'inventory') {
    const item = state.items.find((i) => i.id === id);
    if (!item) return state;

    const buyQty = getSuggestedBuyQty(item);
    const updatedItem: InventoryItem = {
      ...item,
      quantity: Number((item.quantity + buyQty).toFixed(2)),
      manualNeeded: false,
      customBuyQty: undefined,
      updatedBy: actor.id,
      updatedAt: now,
    };

    const purchasedRecord: PurchasedSessionEntry = {
      id: makeId('pur'),
      sourceType: 'inventory',
      sourceId: item.id,
      name: item.name,
      emoji: item.emoji,
      category: item.category,
      quantityBought: buyQty,
      unit: item.unit,
      boughtBy: actor.id,
      boughtAt: now,
      previousManualNeeded: item.manualNeeded,
      previousCustomBuyQty: item.customBuyQty,
    };

    return {
      ...state,
      items: state.items.map((i) => (i.id === id ? updatedItem : i)),
      purchasedSession: [purchasedRecord, ...state.purchasedSession],
      activities: prependActivity(
        state.activities,
        actor,
        'buy',
        item.emoji,
        `compró ${buyQty} ${item.unit} de ${item.name} (repuesto en ${CATEGORIES.find((c) => c.id === item.category)?.shortLabel ?? 'casa'})`,
        now
      ),
    };
  }

  const extra = state.extras.find((e) => e.id === id);
  if (!extra) return state;

  const purchasedRecord: PurchasedSessionEntry = {
    id: makeId('pur'),
    sourceType: 'extra',
    sourceId: extra.id,
    name: extra.name,
    emoji: extra.emoji,
    category: extra.category,
    quantityBought: extra.quantity,
    unit: extra.unit,
    boughtBy: actor.id,
    boughtAt: now,
    previousExtra: extra,
  };

  return {
    ...state,
    extras: state.extras.filter((e) => e.id !== id),
    purchasedSession: [purchasedRecord, ...state.purchasedSession],
    activities: prependActivity(
      state.activities,
      actor,
      'buy',
      extra.emoji,
      `compró el extra: ${extra.name} (${extra.quantity} ${extra.unit})`,
      now
    ),
  };
}

export function undoPurchasedEntry(
  state: HouseholdState,
  purchaseId: string,
  actorId = state.activePartnerId,
  now = Date.now()
): HouseholdState {
  const record = state.purchasedSession.find((p) => p.id === purchaseId);
  if (!record) return state;

  const actor = getPartnerById(state, actorId);

  if (record.sourceType === 'inventory') {
    return {
      ...state,
      items: state.items.map((item) =>
        item.id === record.sourceId
          ? {
              ...item,
              quantity: Math.max(0, Number((item.quantity - record.quantityBought).toFixed(2))),
              manualNeeded: record.previousManualNeeded ?? false,
              customBuyQty: record.previousCustomBuyQty,
              updatedBy: actor.id,
              updatedAt: now,
            }
          : item
      ),
      purchasedSession: state.purchasedSession.filter((p) => p.id !== purchaseId),
      activities: prependActivity(
        state.activities,
        actor,
        'undo_buy',
        record.emoji,
        `deshizo la compra de ${record.name}`,
        now
      ),
    };
  }

  return {
    ...state,
    extras: record.previousExtra ? [record.previousExtra, ...state.extras] : state.extras,
    purchasedSession: state.purchasedSession.filter((p) => p.id !== purchaseId),
    activities: prependActivity(
      state.activities,
      actor,
      'undo_buy',
      record.emoji,
      `devolvió "${record.name}" a la lista de compras`,
      now
    ),
  };
}

export function clearPurchasedSession(state: HouseholdState): HouseholdState {
  return {
    ...state,
    purchasedSession: [],
  };
}

export function simulatePartnerAction(
  state: HouseholdState,
  mode: 'consume' | 'buy' | 'antojo',
  now = Date.now()
): { nextState: HouseholdState; bannerText: string } {
  const otherPartner =
    state.partners.find((p) => p.id !== state.activePartnerId) ?? state.partners[1];

  if (mode === 'buy') {
    const list = buildShoppingList(state);
    if (list.length > 0) {
      const target = list[0];
      const nextState = completeShoppingEntry(
        state,
        target.sourceType,
        target.id,
        otherPartner.id,
        now
      );
      return {
        nextState,
        bannerText: `${otherPartner.avatar} ${otherPartner.name} acaba de comprar ${target.emoji} ${target.name} (+${target.buyQuantity} ${target.unit})`,
      };
    }
  }

  if (mode === 'consume') {
    const stockedItems = state.items.filter((i) => i.quantity > 0);
    if (stockedItems.length > 0) {
      const target = stockedItems[Math.floor(now % stockedItems.length)];
      const nextState = adjustItemStock(state, target.id, -1, otherPartner.id, now);
      const updated = nextState.items.find((i) => i.id === target.id)!;
      const suffix = needsRestock(updated) ? ' → pasó a Compras' : '';
      return {
        nextState,
        bannerText: `${otherPartner.avatar} ${otherPartner.name} descontó 1 ${target.emoji} ${target.name} en casa${suffix}`,
      };
    }
  }

  const samples = [
    { name: 'Helado de chocolate', category: 'congelados' as CategoryId },
    { name: 'Paltas Hass para la once', category: 'refri' as CategoryId },
    { name: 'Papas fritas para la peli', category: 'despensa' as CategoryId },
    { name: 'Queso crema para picoteo', category: 'refri' as CategoryId },
  ];
  const pick = samples[Math.floor(now % samples.length)];
  const nextState = addExtraShoppingItem(
    state,
    { name: pick.name, category: pick.category, quantity: 1 },
    otherPartner.id,
    now
  );
  return {
    nextState,
    bannerText: `${otherPartner.avatar} ${otherPartner.name} agregó un antojo: ${pick.name}`,
  };
}

export function buildWhatsAppShoppingText(state: HouseholdState): string {
  const list = buildShoppingList(state);
  if (list.length === 0) {
    return `🏡 *${state.householdName} — CoDespensa*\n¡Tenemos todo al día en la casa! No falta nada por comprar.`;
  }

  const lines: string[] = [
    `🛒 *Lista de Compras — ${state.householdName}*`,
    `_(${list.length} productos pendientes)_`,
    '',
  ];

  for (const cat of CATEGORIES) {
    const itemsInCat = list.filter((entry) => entry.category === cat.id);
    if (itemsInCat.length === 0) continue;

    lines.push(`${cat.emoji} *${cat.label.toUpperCase()}*`);
    for (const item of itemsInCat) {
      const urgentTag = item.isUrgentOut ? ' ⚠️' : item.sourceType === 'extra' ? ' ✨' : '';
      const noteText = item.note ? ` _(${item.note})_` : '';
      lines.push(`• [ ] ${item.name}: *${item.buyQuantity} ${item.unit}*${urgentTag}${noteText}`);
    }
    lines.push('');
  }

  lines.push(`Generado con *CoDespensa* (${state.inviteCode})`);
  return lines.join('\n');
}

export function createInitialHouseholdState(): HouseholdState {
  const now = Date.now();
  const p1: PartnerProfile = {
    id: 'p1',
    name: 'Camila',
    avatar: '👩🏻',
    color: 'rose',
  };
  const p2: PartnerProfile = {
    id: 'p2',
    name: 'Diego',
    avatar: '🧑🏻',
    color: 'sky',
  };

  const items: InventoryItem[] = [
    // Refri y Fiambrería
    {
      id: 'inv_jamon',
      name: 'Jamón acaramelado',
      emoji: '🥓',
      category: 'refri',
      quantity: 0,
      minStock: 1,
      unit: 'pack',
      manualNeeded: false,
      note: '200g para la once',
      updatedBy: p1.id,
      updatedAt: now - 1000 * 60 * 18,
    },
    {
      id: 'inv_queso',
      name: 'Queso mantecoso laminado',
      emoji: '🧀',
      category: 'refri',
      quantity: 1,
      minStock: 1,
      unit: 'pack',
      manualNeeded: true,
      note: 'Quedan 2 láminas',
      updatedBy: p1.id,
      updatedAt: now - 1000 * 60 * 35,
    },
    {
      id: 'inv_leche',
      name: 'Leche sin lactosa',
      emoji: '🥛',
      category: 'refri',
      quantity: 1,
      minStock: 3,
      unit: 'caja',
      manualNeeded: false,
      updatedBy: p2.id,
      updatedAt: now - 1000 * 60 * 90,
    },
    {
      id: 'inv_huevos',
      name: 'Bandeja de huevos (12)',
      emoji: '🥚',
      category: 'refri',
      quantity: 1,
      minStock: 1,
      unit: 'caja',
      manualNeeded: false,
      updatedBy: p2.id,
      updatedAt: now - 1000 * 60 * 240,
    },
    {
      id: 'inv_mantequilla',
      name: 'Mantequilla con sal',
      emoji: '🧈',
      category: 'refri',
      quantity: 1,
      minStock: 1,
      unit: 'un.',
      manualNeeded: false,
      updatedBy: p1.id,
      updatedAt: now - 1000 * 60 * 320,
    },

    // Congelados
    {
      id: 'inv_pollo',
      name: 'Pechuga de pollo congelada',
      emoji: '🍗',
      category: 'congelados',
      quantity: 2,
      minStock: 2,
      unit: 'bolsa',
      manualNeeded: false,
      updatedBy: p2.id,
      updatedAt: now - 1000 * 60 * 180,
    },
    {
      id: 'inv_choclo',
      name: 'Choclo congelado',
      emoji: '🌽',
      category: 'congelados',
      quantity: 0,
      minStock: 1,
      unit: 'bolsa',
      manualNeeded: false,
      updatedBy: p2.id,
      updatedAt: now - 1000 * 60 * 50,
    },
    {
      id: 'inv_hamburguesas',
      name: 'Hamburguesas caseras',
      emoji: '🍔',
      category: 'congelados',
      quantity: 4,
      minStock: 2,
      unit: 'un.',
      manualNeeded: false,
      updatedBy: p1.id,
      updatedAt: now - 1000 * 60 * 400,
    },

    // Despensa
    {
      id: 'inv_arroz',
      name: 'Arroz grado 1',
      emoji: '🍚',
      category: 'despensa',
      quantity: 2,
      minStock: 2,
      unit: 'kg',
      manualNeeded: false,
      updatedBy: p1.id,
      updatedAt: now - 1000 * 60 * 500,
    },
    {
      id: 'inv_tallarines',
      name: 'Tallarines N°5',
      emoji: '🍝',
      category: 'despensa',
      quantity: 3,
      minStock: 2,
      unit: 'pack',
      manualNeeded: false,
      updatedBy: p2.id,
      updatedAt: now - 1000 * 60 * 600,
    },
    {
      id: 'inv_cafe',
      name: 'Café en grano / soluble',
      emoji: '☕',
      category: 'despensa',
      quantity: 1,
      minStock: 1,
      unit: 'frasco',
      manualNeeded: false,
      updatedBy: p1.id,
      updatedAt: now - 1000 * 60 * 720,
    },
    {
      id: 'inv_pan',
      name: 'Pan de molde integral',
      emoji: '🍞',
      category: 'despensa',
      quantity: 0,
      minStock: 1,
      unit: 'bolsa',
      manualNeeded: false,
      updatedBy: p2.id,
      updatedAt: now - 1000 * 60 * 25,
    },

    // Útiles de Aseo
    {
      id: 'inv_lavalozas',
      name: 'Lavalozas concentrado',
      emoji: '🧴',
      category: 'aseo',
      quantity: 0,
      minStock: 1,
      unit: 'un.',
      manualNeeded: false,
      updatedBy: p1.id,
      updatedAt: now - 1000 * 60 * 12,
    },
    {
      id: 'inv_papel',
      name: 'Papel higiénico (pack 8)',
      emoji: '🧻',
      category: 'aseo',
      quantity: 2,
      minStock: 1,
      unit: 'pack',
      manualNeeded: false,
      updatedBy: p2.id,
      updatedAt: now - 1000 * 60 * 840,
    },
    {
      id: 'inv_detergente',
      name: 'Detergente ropa líquido',
      emoji: '🧼',
      category: 'aseo',
      quantity: 1,
      minStock: 1,
      unit: 'L',
      manualNeeded: false,
      updatedBy: p1.id,
      updatedAt: now - 1000 * 60 * 960,
    },
    {
      id: 'inv_bolsas',
      name: 'Bolsas de basura 70x90',
      emoji: '🗑️',
      category: 'aseo',
      quantity: 1,
      minStock: 2,
      unit: 'pack',
      manualNeeded: false,
      updatedBy: p2.id,
      updatedAt: now - 1000 * 60 * 300,
    },
  ];

  const extras: ExtraShoppingItem[] = [
    {
      id: 'ext_helado',
      name: 'Helado para el viernes',
      emoji: '🍦',
      category: 'congelados',
      quantity: 1,
      unit: 'un.',
      note: 'Frambuesa o chocolate',
      addedBy: p2.id,
      addedAt: now - 1000 * 60 * 8,
    },
  ];

  const activities: ActivityEntry[] = [
    {
      id: 'act_1',
      actorId: p2.id,
      actorName: p2.name,
      actorAvatar: p2.avatar,
      type: 'add_extra',
      emoji: '🍦',
      message: 'anotó extra en la lista: Helado para el viernes (1 un.)',
      createdAt: now - 1000 * 60 * 8,
    },
    {
      id: 'act_2',
      actorId: p1.id,
      actorName: p1.name,
      actorAvatar: p1.avatar,
      type: 'consume',
      emoji: '🧴',
      message: 'descontó 1 un. de Lavalozas concentrado (se acabó → pasó a Compras)',
      createdAt: now - 1000 * 60 * 12,
    },
    {
      id: 'act_3',
      actorId: p1.id,
      actorName: p1.name,
      actorAvatar: p1.avatar,
      type: 'consume',
      emoji: '🥓',
      message: 'descontó 1 pack de Jamón acaramelado (se acabó → pasó a Compras)',
      createdAt: now - 1000 * 60 * 18,
    },
    {
      id: 'act_4',
      actorId: p2.id,
      actorName: p2.name,
      actorAvatar: p2.avatar,
      type: 'consume',
      emoji: '🍞',
      message: 'descontó 1 bolsa de Pan de molde integral (se acabó → pasó a Compras)',
      createdAt: now - 1000 * 60 * 25,
    },
    {
      id: 'act_5',
      actorId: p1.id,
      actorName: p1.name,
      actorAvatar: p1.avatar,
      type: 'flag_low',
      emoji: '🧀',
      message: 'marcó "Queso mantecoso laminado" como queda poquito (enviado a Compras)',
      createdAt: now - 1000 * 60 * 35,
    },
  ];

  return {
    householdName: 'Nuestro Hogar',
    inviteCode: 'HOGAR-482',
    activePartnerId: p1.id,
    partners: [p1, p2],
    items,
    extras,
    purchasedSession: [],
    activities,
  };
}
