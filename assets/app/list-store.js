/* 三个清单使用相同的 version 2 项目格式；旧轻清单数组始终按完整名称迁移。 */
(function (root) {
    'use strict';
    const data = root.FoodData || (typeof require === 'function' ? require('./data.js') : null);
    const keys = { wishlist: 'picker_wishlist_items', snacks: 'picker_snacks_items' };
    function decode(raw) {
        if (!raw) return { version: 2, items: [], categoryOrder: [], collapsedCategories: [] };
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            if (parsed.some(item => typeof item !== 'string')) throw new Error('清单包含非文本记录');
            // 不使用 upgradeItem：旧轻清单从来没有分类，中文或英文空格也是名称的一部分。
            const items = parsed.filter(item => item.trim()).map(name => name.includes(' ') ? '未分类 ' + name : name);
            return { version: 2, items, categoryOrder: items.length ? ['未分类'] : [], collapsedCategories: [] };
        }
        if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.items) || parsed.items.some(item => typeof item !== 'string')) throw new Error('清单格式不受支持');
        const categories = [...new Set(parsed.items.map(item => data.splitItem(item).category))];
        const order = Array.isArray(parsed.categoryOrder) ? parsed.categoryOrder.filter(cat => categories.includes(cat)) : [];
        const collapsed = Array.isArray(parsed.collapsedCategories) ? parsed.collapsedCategories.filter(cat => categories.includes(cat)) : [];
        return { version: 2, items: [...parsed.items], categoryOrder: [...new Set(order.concat(categories))], collapsedCategories: collapsed };
    }
    function load(section, storage) {
        const key = keys[section];
        if (!key) throw new Error('未知清单');
        const raw = storage.getItem(key);
        const state = decode(raw);
        if (raw && Array.isArray(JSON.parse(raw))) {
            if (!storage.getItem(key + '_before_categories_backup')) storage.setItem(key + '_before_categories_backup', raw);
            storage.setItem(key, JSON.stringify(state));
        }
        return state;
    }
    function save(section, state, storage) {
        const key = keys[section];
        if (!key) throw new Error('未知清单');
        const record = { version: 2, items: [...state.items], categoryOrder: [...state.categoryOrder], collapsedCategories: [...state.collapsedCategories] };
        storage.setItem(key, JSON.stringify(record));
    }
    function planMove(source, target, index) {
        const item = source.items[index];
        if (typeof item !== 'string') throw new Error('原条目已不存在，请重新选择');
        if (target.items.some(value => value.trim().toLowerCase() === item.trim().toLowerCase())) throw new Error('目标清单已有相同类别和名称的条目，未移动');
        const category = data.splitItem(item).category;
        const sourceItems = source.items.filter((_, position) => position !== index);
        const targetItems = [...target.items];
        let insertAt = targetItems.length;
        for (let position = targetItems.length - 1; position >= 0; position--) {
            if (data.splitItem(targetItems[position]).category === category) { insertAt = position + 1; break; }
        }
        targetItems.splice(insertAt, 0, item);
        const categories = new Set(sourceItems.map(value => data.splitItem(value).category));
        return { item, source: { ...source, items: sourceItems,
            categoryOrder: source.categoryOrder.filter(value => categories.has(value)),
            collapsedCategories: source.collapsedCategories.filter(value => categories.has(value)),
            uncheckedCategories: (source.uncheckedCategories || []).filter(value => categories.has(value)) },
            target: { ...target, items: targetItems,
                categoryOrder: [...new Set([...target.categoryOrder, category])],
                collapsedCategories: [...target.collapsedCategories] } };
    }
    function commitWrites(storage, writes) {
        const previous = writes.map(([key]) => [key, storage.getItem(key)]);
        let written = 0;
        try {
            for (const [key, value] of writes) { storage.setItem(key, value); written++; }
        } catch (error) {
            let rollbackFailed = false;
            for (let index = written - 1; index >= 0; index--) {
                const [key, value] = previous[index];
                try { if (value === null) storage.removeItem(key); else storage.setItem(key, value); }
                catch (_) { rollbackFailed = true; }
            }
            throw new Error(rollbackFailed ? '保存失败，回退未完全成功；请备份两个清单后检查，原条目未从内存删除' : '保存失败，移动已取消，原记录保持不变');
        }
    }
    const api = { keys, decode, load, save, planMove, commitWrites };
    root.FoodLists = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
