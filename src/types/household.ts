export type CategoryId = 'refri' | 'congelados' | 'despensa' | 'aseo' | 'otros';

export type UnitType = 'un.' | 'pack' | 'kg' | 'g' | 'L' | 'bolsa' | 'caja' | 'frasco';

export type PartnerColor = 'rose' | 'sky' | 'emerald' | 'amber' | 'violet';

export interface PartnerProfile {
  id: string;
  name: string;
  avatar: string;
  color: PartnerColor;
}

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  shortLabel: string;
  emoji: string;
  description: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  emoji: string;
  category: CategoryId;
  quantity: number;
  minStock: number;
  unit: UnitType;
  manualNeeded: boolean;
  customBuyQty?: number;
  note?: string;
  updatedBy: string;
  updatedAt: number;
}

export interface ExtraShoppingItem {
  id: string;
  name: string;
  emoji: string;
  category: CategoryId;
  quantity: number;
  unit: UnitType;
  note?: string;
  addedBy: string;
  addedAt: number;
}

export interface PurchasedSessionEntry {
  id: string;
  sourceType: 'inventory' | 'extra';
  sourceId: string;
  name: string;
  emoji: string;
  category: CategoryId;
  quantityBought: number;
  unit: UnitType;
  boughtBy: string;
  boughtAt: number;
  previousExtra?: ExtraShoppingItem;
  previousManualNeeded?: boolean;
  previousCustomBuyQty?: number;
}

export type ActivityType =
  | 'consume'
  | 'restock'
  | 'buy'
  | 'add_item'
  | 'add_extra'
  | 'flag_low'
  | 'undo_buy';

export interface ActivityEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorAvatar: string;
  type: ActivityType;
  message: string;
  emoji: string;
  createdAt: number;
}

export interface ShoppingListEntry {
  key: string;
  sourceType: 'inventory' | 'extra';
  id: string;
  name: string;
  emoji: string;
  category: CategoryId;
  buyQuantity: number;
  currentStock: number;
  minStock: number;
  unit: UnitType;
  note?: string;
  isUrgentOut: boolean;
  reasonLabel: string;
  requestedBy: string;
}

export interface HouseholdState {
  householdName: string;
  inviteCode: string;
  activePartnerId: string;
  partners: [PartnerProfile, PartnerProfile];
  items: InventoryItem[];
  extras: ExtraShoppingItem[];
  purchasedSession: PurchasedSessionEntry[];
  activities: ActivityEntry[];
}
