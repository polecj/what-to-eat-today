const { test } = require('node:test');
const assert = require('node:assert/strict');
const lists = require('../assets/app/list-store.js');
const data = require('../assets/app/data.js');
function storage(values = {}) {
    const map = new Map(Object.entries(values));
    return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
}
test('old secondary records always migrate as full uncategorized names', () => {
    const old = ['Burger King', '一食 兰州拉面', '路边摊🍜', '炸串'];
    const state = lists.decode(JSON.stringify(old));
    assert.deepEqual(state.items.map(item => data.splitItem(item).name), old);
    assert.ok(state.items.every(item => data.splitItem(item).category === '未分类'));
    assert.deepEqual(state.categoryOrder, ['未分类']);
});
test('migration backs up each original list independently and is idempotent', () => {
    const original = JSON.stringify(['Burger King']);
    const store = storage({ picker_wishlist_items: original, picker_snacks_items: JSON.stringify(['炸串']) });
    const first = lists.load('wishlist', store);
    assert.equal(store.getItem('picker_wishlist_items_before_categories_backup'), original);
    assert.deepEqual(lists.load('wishlist', store), first);
    assert.equal(store.getItem('picker_snacks_items'), JSON.stringify(['炸串']));
});
test('new classified data round trips item and category order separately', () => {
    const store = storage();
    const state = { items: ['校外餐馆 火锅', '外卖 Burger King'], categoryOrder: ['外卖', '校外餐馆'], collapsedCategories: ['外卖'] };
    lists.save('snacks', state, store);
    const restored = lists.load('snacks', store);
    assert.deepEqual(restored, { version: 2, ...state });
    assert.equal(store.getItem('picker_wishlist_items'), null);
    assert.equal(store.getItem('picker_items'), null);
});
test('moving preserves the exact category/name and inserts at the end of its target category', () => {
    const source = { items: ['外卖 Burger King🍔', '堂食 面条'], categoryOrder: ['外卖', '堂食'], collapsedCategories: ['外卖'], uncheckedCategories: ['外卖'] };
    const target = { items: ['外卖 麦当劳', '堂食 饺子'], categoryOrder: ['外卖', '堂食'], collapsedCategories: ['堂食'] };
    const moved = lists.planMove(source, target, 0);
    assert.equal(moved.item, source.items[0]);
    assert.deepEqual(moved.target.items, ['外卖 麦当劳', '外卖 Burger King🍔', '堂食 饺子']);
    assert.deepEqual(moved.source.items, ['堂食 面条']);
    assert.deepEqual(moved.source.categoryOrder, ['堂食']);
    assert.deepEqual(moved.source.collapsedCategories, []);
    assert.deepEqual(moved.source.uncheckedCategories, []);
    assert.equal(source.items.length, 2, 'planning must not mutate originals');
    const empty = { items: [], categoryOrder: [], collapsedCategories: [] };
    assert.deepEqual(lists.planMove(source, empty, 0).target.categoryOrder, ['外卖']);
});
test('duplicate move is rejected without changing either list', () => {
    const source = { items: ['外卖 Burger King'], categoryOrder: ['外卖'], collapsedCategories: [] };
    const target = { ...source, items: ['外卖 BURGER KING'] };
    assert.throws(() => lists.planMove(source, target, 0), /已有相同/);
    assert.equal(source.items.length, 1);
    assert.equal(target.items.length, 1);
});
test('failed source write rolls back destination and keeps original source', () => {
    const map = new Map([['target', 'old target'], ['source', 'old source']]);
    const store = { getItem: key => map.get(key) ?? null, removeItem: key => map.delete(key), setItem(key, value) {
        if (key === 'source' && value === 'new source') throw new Error('quota');
        map.set(key, value);
    } };
    assert.throws(() => lists.commitWrites(store, [['target', 'new target'], ['source', 'new source']]), /移动已取消/);
    assert.equal(map.get('target'), 'old target');
    assert.equal(map.get('source'), 'old source');
    lists.commitWrites(store, [['target', 'success']]);
    assert.equal(map.get('target'), 'success');
});
test('damaged or unknown secondary storage is rejected, not overwritten', () => {
    const store = storage({ picker_snacks_items: '{bad' });
    assert.throws(() => lists.load('snacks', store));
    assert.equal(store.getItem('picker_snacks_items'), '{bad');
    assert.throws(() => lists.decode('{"version":3,"items":[]}'));
});
