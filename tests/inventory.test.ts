import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addExtraShoppingItem,
  addInventoryItem,
  adjustItemStock,
  buildShoppingList,
  buildWhatsAppShoppingText,
  completeShoppingEntry,
  createInitialHouseholdState,
  inferEmojiAndCategory,
  needsRestock,
  simulatePartnerAction,
  toggleItemManualNeeded,
  undoPurchasedEntry,
} from '../src/engine/inventoryEngine.ts';

describe('CoDespensa Inventory & Couple Shopping Engine', () => {
  it('automatically moves an inventory item to shopping list when deducted to 0', () => {
    const initial = createInitialHouseholdState();
    const huevos = initial.items.find((i) => i.id === 'inv_huevos')!;
    assert.equal(huevos.quantity, 1);
    assert.equal(needsRestock(huevos), false);

    const afterConsume = adjustItemStock(initial, 'inv_huevos', -1, 'p1');
    const updatedHuevos = afterConsume.items.find((i) => i.id === 'inv_huevos')!;
    assert.equal(updatedHuevos.quantity, 0);
    assert.equal(needsRestock(updatedHuevos), true);

    const shopping = buildShoppingList(afterConsume);
    const inList = shopping.find((s) => s.id === 'inv_huevos');
    assert.ok(inList, 'Huevos should appear automatically in shopping list');
    assert.equal(inList.buyQuantity, 1);
    assert.equal(inList.isUrgentOut, true);
  });

  it('restocks home inventory automatically when purchased from shopping list and supports undo', () => {
    const initial = createInitialHouseholdState();
    // Leche starts with quantity 1 and minStock 3 -> needs 2 boxes
    const listBefore = buildShoppingList(initial);
    const lecheEntry = listBefore.find((s) => s.id === 'inv_leche')!;
    assert.ok(lecheEntry);
    assert.equal(lecheEntry.buyQuantity, 2);

    const afterPurchase = completeShoppingEntry(initial, 'inventory', 'inv_leche', 'p2');
    const lecheAfter = afterPurchase.items.find((i) => i.id === 'inv_leche')!;
    assert.equal(lecheAfter.quantity, 3);
    assert.equal(needsRestock(lecheAfter), false);
    assert.equal(afterPurchase.purchasedSession.length, 1);

    // Undo purchase restores previous state
    const purchaseId = afterPurchase.purchasedSession[0].id;
    const afterUndo = undoPurchasedEntry(afterPurchase, purchaseId, 'p2');
    const lecheUndone = afterUndo.items.find((i) => i.id === 'inv_leche')!;
    assert.equal(lecheUndone.quantity, 1);
    assert.equal(needsRestock(lecheUndone), true);
  });

  it('supports manual "queda poquito" alert even when quantity >= minStock', () => {
    const initial = createInitialHouseholdState();
    const cafe = initial.items.find((i) => i.id === 'inv_cafe')!;
    assert.equal(cafe.quantity, 1);
    assert.equal(cafe.minStock, 1);
    assert.equal(needsRestock(cafe), false);

    const flagged = toggleItemManualNeeded(initial, 'inv_cafe', 'p1');
    const shopping = buildShoppingList(flagged);
    assert.ok(shopping.some((s) => s.id === 'inv_cafe'));

    // Purchasing clears manualNeeded and increments stock
    const bought = completeShoppingEntry(flagged, 'inventory', 'inv_cafe', 'p2');
    const cafeAfter = bought.items.find((i) => i.id === 'inv_cafe')!;
    assert.equal(cafeAfter.quantity, 2);
    assert.equal(cafeAfter.manualNeeded, false);
  });

  it('handles one-off extras/antojos without polluting permanent inventory', () => {
    const initial = createInitialHouseholdState();
    const prevItemsCount = initial.items.length;

    const withAntojo = addExtraShoppingItem(
      initial,
      { name: 'Vino Carmenere para el sábado', quantity: 1 },
      'p1'
    );
    assert.equal(withAntojo.items.length, prevItemsCount);
    const addedExtra = withAntojo.extras[0];
    assert.equal(addedExtra.emoji, '🍷');

    const afterBuy = completeShoppingEntry(withAntojo, 'extra', addedExtra.id, 'p2');
    assert.equal(afterBuy.items.length, prevItemsCount);
    assert.ok(!afterBuy.extras.some((e) => e.id === addedExtra.id));
  });

  it('infers category and emoji for common household items and builds WhatsApp export', () => {
    assert.deepEqual(inferEmojiAndCategory('Queso gauda laminado'), {
      category: 'refri',
      emoji: '🧀',
    });
    assert.deepEqual(inferEmojiAndCategory('Detergente líquido'), {
      category: 'aseo',
      emoji: '🧴',
    });
    assert.deepEqual(inferEmojiAndCategory('Helado artesanal'), {
      category: 'congelados',
      emoji: '🍦',
    });

    const state = addInventoryItem(createInitialHouseholdState(), {
      name: 'Cloro gel baño',
      quantity: 0,
      minStock: 1,
    });
    const text = buildWhatsAppShoppingText(state);
    assert.ok(text.includes('Cloro gel baño'));
    assert.ok(text.includes('ÚTILES DE ASEO'));
  });

  it('simulates partner actions attributing activity to the other partner', () => {
    const initial = createInitialHouseholdState();
    assert.equal(initial.activePartnerId, 'p1');

    const { nextState, bannerText } = simulatePartnerAction(initial, 'buy');
    assert.ok(bannerText.includes('Diego'));
    assert.equal(nextState.activities[0].actorId, 'p2');
  });
});
