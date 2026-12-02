const STORAGE_KEY = 'picker_items';
const CATEGORY_ORDER_KEY = 'picker_category_order';
const COLLAPSED_CATEGORIES_KEY = 'picker_collapsed_categories';
const UNCHECKED_CATEGORIES_KEY = 'picker_unchecked_categories';
const DRAW_HISTORY_KEY = 'picker_draw_history';
const PICK_COUNTS_KEY = 'picker_pick_counts';
const EATEN_COUNTS_KEY = 'picker_eaten_counts';
const GUIDE_PROMPT_DISABLED_KEY = 'picker_guide_prompt_disabled';
const DRAW_DURATION_KEY = 'picker_draw_duration_seconds';
const DRAW_DURATION_DEFAULT = 2.5;
const DRAW_DURATION_MIN = 0.3;
const DRAW_DURATION_MAX = 8;
const DRAW_WEIGHTS_KEY = 'picker_draw_weights';
const WEIGHT_OPTIONS = [
    { value: 'less', label: '更少出现' },
    { value: 'normal', label: '正常' },
    { value: 'more', label: '更多出现' },
];
const UNCATEGORIZED = '未分类';
let activeSection = 'picker';
const sectionStates = new Map();
const sectionLoadErrors = new Map();
function isPickerSection() { return activeSection === 'picker'; }
function saveSecondaryState() {
    if (isTeachingStorageActive()) return;
    if (sectionLoadErrors.has(activeSection)) throw new Error(sectionLoadErrors.get(activeSection));
    FoodLists.save(activeSection, { items, categoryOrder, collapsedCategories }, localStorage);
}
const LEGACY_STORAGE = (() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY))?.version !== 2; } catch { return true; } })();
const migrateKey = item => LEGACY_STORAGE ? FoodData.upgradeItem(item) : item;


// 从 localStorage 读取
function loadItems() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed) ? parsed : parsed?.items;
        return Array.isArray(list) ? list.filter(item => typeof item === 'string').map(item => migrateKey(item.trim())).filter(Boolean) : [];
    } catch { return []; }
}

function isTeachingStorageActive() {
    return document.body?.classList?.contains('teaching-mode') && savedMainState;
}

// 写入 localStorage
function saveItems(items) {
    if (isTeachingStorageActive()) return;
    if (!isPickerSection()) { saveSecondaryState(); return; }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, items }));
}

function loadCategoryOrder() {
    try {
        const raw = localStorage.getItem(CATEGORY_ORDER_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
}

function saveCategoryOrder(order) {
    if (isTeachingStorageActive()) return;
    if (!isPickerSection()) { saveSecondaryState(); return; }
    localStorage.setItem(CATEGORY_ORDER_KEY, JSON.stringify(order));
}

function loadCollapsedCategories() {
    try {
        const raw = localStorage.getItem(COLLAPSED_CATEGORIES_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
}

function saveCollapsedCategories(categories) {
    if (isTeachingStorageActive()) return;
    if (!isPickerSection()) { saveSecondaryState(); return; }
    localStorage.setItem(COLLAPSED_CATEGORIES_KEY, JSON.stringify(categories));
}

function loadUncheckedCategories() {
    try {
        const raw = localStorage.getItem(UNCHECKED_CATEGORIES_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch { return []; }
}

function saveUncheckedCategories(categories) {
    if (isTeachingStorageActive()) return;
    if (!isPickerSection()) { saveSecondaryState(); return; }
    localStorage.setItem(UNCHECKED_CATEGORIES_KEY, JSON.stringify(categories));
}

function loadDrawHistory() {
    try {
        const raw = localStorage.getItem(DRAW_HISTORY_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter(item => typeof item === 'string').map(item => migrateKey(item.trim())).filter(Boolean) : [];
    } catch { return []; }
}

function saveDrawHistory(history) {
    if (!isPickerSection()) return;
    if (isTeachingStorageActive()) return;
    localStorage.setItem(DRAW_HISTORY_KEY, JSON.stringify(history));
}

function loadPickCounts() {
    try {
        const raw = localStorage.getItem(PICK_COUNTS_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? Object.fromEntries(Object.entries(parsed).map(([key, value]) => [migrateKey(key), value])) : {};
    } catch { return {}; }
}

function savePickCounts(counts) {
    if (!isPickerSection()) return;
    if (isTeachingStorageActive()) return;
    localStorage.setItem(PICK_COUNTS_KEY, JSON.stringify(counts));
}

function incrementPickCount(item) {
    if (!item || !isPickerSection() || isTeachingStorageActive()) return;
    pickCounts[item] = (pickCounts[item] || 0) + 1;
    savePickCounts(pickCounts);
    render();
}

function loadEatenCounts() {
    try {
        var raw = localStorage.getItem(EATEN_COUNTS_KEY);
        if (!raw) return {};
        var parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? Object.fromEntries(Object.entries(parsed).map(([key, value]) => [migrateKey(key), value])) : {};
    } catch { return {}; }
}

function saveEatenCounts(counts) {
    if (!isPickerSection()) return;
    if (isTeachingStorageActive()) return;
    localStorage.setItem(EATEN_COUNTS_KEY, JSON.stringify(counts));
}

function incrementEatenCount(item) {
    if (!item || isTeachingStorageActive()) return;
    eatenCounts[item] = (eatenCounts[item] || 0) + 1;
    saveEatenCounts(eatenCounts);
    render();
}

function resetPickCounts() {
    pickCounts = {};
    eatenCounts = {};
    savePickCounts(pickCounts);
    saveEatenCounts(eatenCounts);
    render();
    renderStats();
    showToast('统计数据已归零');
}

function isGuidePromptDisabled() {
    return localStorage.getItem(GUIDE_PROMPT_DISABLED_KEY) === '1';
}

function setGuidePromptDisabled() {
    localStorage.setItem(GUIDE_PROMPT_DISABLED_KEY, '1');
}

function getWeightMultiplier(weight) {
    if (weight === 'less') return 0.5;
    if (weight === 'more') return 2;
    return 1;
}

function loadDrawWeights() {
    try {
        const raw = localStorage.getItem(DRAW_WEIGHTS_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? Object.fromEntries(Object.entries(parsed).map(([key, value]) => [migrateKey(key), value])) : {};
    } catch { return {}; }
}

function saveDrawWeights(weights) {
    if (!isPickerSection()) return;
    if (isTeachingStorageActive()) return;
    var cleaned = {};
    var keys = Object.keys(weights);
    for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        var v = weights[k];
        if (v && v !== 'normal') cleaned[k] = v;
    }
    if (Object.keys(cleaned).length === 0) {
        localStorage.removeItem(DRAW_WEIGHTS_KEY);
    } else {
        localStorage.setItem(DRAW_WEIGHTS_KEY, JSON.stringify(cleaned));
    }
}

function loadDrawDurationSeconds() {
    const value = parseFloat(localStorage.getItem(DRAW_DURATION_KEY));
    if (!Number.isFinite(value)) return DRAW_DURATION_DEFAULT;
    return Math.min(DRAW_DURATION_MAX, Math.max(DRAW_DURATION_MIN, Math.round(value * 10) / 10));
}

function saveDrawDurationSeconds(value) {
    if (!isPickerSection()) return;
    if (isTeachingStorageActive()) return;
    localStorage.setItem(DRAW_DURATION_KEY, value.toFixed(1));
}

function setDrawDurationSeconds(value) {
    drawDurationSeconds = Math.min(DRAW_DURATION_MAX, Math.max(DRAW_DURATION_MIN, Math.round(value * 10) / 10));
    saveDrawDurationSeconds(drawDurationSeconds);
    updateDrawDurationDisplay();
}

function updateDrawDurationDisplay() {
    var valueEl = document.getElementById('drawDurationValue');
    if (valueEl) valueEl.textContent = drawDurationSeconds.toFixed(1) + 's';
    var minusBtn = document.getElementById('drawDurationMinusBtn');
    if (minusBtn) minusBtn.disabled = drawDurationSeconds <= DRAW_DURATION_MIN;
    var plusBtn = document.getElementById('drawDurationPlusBtn');
    if (plusBtn) plusBtn.disabled = drawDurationSeconds >= DRAW_DURATION_MAX;
}

let items = loadItems();
let categoryOrder = loadCategoryOrder();
let collapsedCategories = loadCollapsedCategories();
let uncheckedCategories = loadUncheckedCategories();
let autoExpandedCategory = '';
let resultHidden = false;
let latestResultText = '';
let pendingImportData = null;
let undoImportState = null;
let exportReminderTimer = null;
let toastTimer = null;
let hasUnsavedExport = false;
let listSearchQuery = '';
// 搜索展开状态只用于当前视图，绝不写回分类折叠存储。
let searchCollapsedCategories = new Set();
let drawHistory = loadDrawHistory();
let drawHistoryCollapsed = true;
let pickCounts = loadPickCounts();
let eatenCounts = loadEatenCounts();
let drawDurationSeconds = loadDrawDurationSeconds();
let drawWeights = loadDrawWeights();
let activeItemPopoverIndex = -1;
let categoriesToAnimate = new Set();
let categoriesToHighlight = new Set();
let itemsToHighlight = new Set();
let newItemsUntilNextDraw = new Set();
let pickedItemIndex = -1;
let pickedCategory = '';
let teachingItems = [];
let teachingCategoryOrder = [];
let savedMainState = null;
let suppressNextListAnimation = false;
let teachingStep = 0;
let teachingLatestStep = 0;
let teachingStep4Released = false;
let teachingStep4ReleaseTimer = null;
let teachingPickDone = false;
let teachingConfirmDone = false;
let teachingMockImportDone = false;
let teachingFeatureIndex = 0;
let ignoreNextEditOutsideClick = false;
let guideAttentionDismissed = false;
let guideTipFadeTimer = null;

function getItemCategory(item) {
    return FoodData.splitItem(item).category;
}

function getItemDisplay(item) {
    const parts = FoodData.splitItem(item);
    return parts.category === UNCATEGORIZED ? parts.name : item;
}

function getOrderedCategories(categories) {
    const categorySet = new Set(categories);
    const ordered = categoryOrder.filter(category => categorySet.has(category));
    const missing = categories
        .filter(category => !ordered.includes(category))
        .sort((a, b) => {
            if (a === UNCATEGORIZED) return 1;
            if (b === UNCATEGORIZED) return -1;
            return a.localeCompare(b, 'zh-CN');
        });
    return ordered.concat(missing);
}

function buildGroups() {
    const groupMap = new Map();

    items.forEach((item, index) => {
        const category = getItemCategory(item);
        if (!groupMap.has(category)) {
            groupMap.set(category, []);
        }
        groupMap.get(category).push({ item, index });
    });

    const categories = getOrderedCategories([...groupMap.keys()]);
    return categories.map(category => ({
        category,
        items: groupMap.get(category)
    }));
}

function flattenGroups(groups) {
    return groups.flatMap(group => group.items.map(({ item }) => item));
}

function insertItemByTime(val) {
    const category = getItemCategory(val);
    let insertAt = items.length;
    for (let i = items.length - 1; i >= 0; i--) {
        if (getItemCategory(items[i]) === category) {
            insertAt = i + 1;
            break;
        }
    }
    items.splice(insertAt, 0, val);
}

function sortItemsWithinGroups(shouldRender = true) {
    sortItems(shouldRender);
}

function moveItemWithinCategory(fromIndex, toIndex, insertAfter = false) {
    const fromItem = items[fromIndex];
    const toItem = items[toIndex];
    if (!fromItem || !toItem) return false;

    const category = getItemCategory(fromItem);
    if (category !== getItemCategory(toItem)) return false;

    const categoryItems = items
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => getItemCategory(item) === category);
    const fromPos = categoryItems.findIndex(({ index }) => index === fromIndex);
    const targetPos = categoryItems.findIndex(({ index }) => index === toIndex);
    if (fromPos < 0 || targetPos < 0) return false;

    const orderedCategoryItems = categoryItems.map(({ item }) => item);
    const [moved] = orderedCategoryItems.splice(fromPos, 1);
    let insertPos = targetPos;
    if (fromPos < targetPos) insertPos--;
    if (insertAfter) insertPos++;
    if (insertPos < 0) insertPos = 0;
    if (insertPos > orderedCategoryItems.length) insertPos = orderedCategoryItems.length;
    if (fromPos === insertPos) return false;
    orderedCategoryItems.splice(insertPos, 0, moved);

    cancelPick();
    let nextCategoryItem = 0;
    items = items.map(item => {
        if (getItemCategory(item) !== category) return item;
        return orderedCategoryItems[nextCategoryItem++];
    });
    saveItems(items);
    return true;
}

function syncCategoryOrder(groups) {
    categoryOrder = groups.map(group => group.category);
    saveCategoryOrder(categoryOrder);
    cleanupCollapsedCategories(categoryOrder);
}

function cleanupCollapsedCategories(categories) {
    collapsedCategories = collapsedCategories.filter(category => categories.includes(category));
    saveCollapsedCategories(collapsedCategories);
    cleanupUncheckedCategories(categories);
}

function cleanupUncheckedCategories(categories) {
    uncheckedCategories = uncheckedCategories.filter(category => categories.includes(category));
    saveUncheckedCategories(uncheckedCategories);
}

function isCategoryDrawEnabled(category) {
    if (!isPickerSection()) return true;
    return !uncheckedCategories.includes(category);
}

function getDrawableItems() {
    return items
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => isCategoryDrawEnabled(getItemCategory(item)));
}

function getDrawableItemIndexes() {
    return new Set(getDrawableItems().map(({ index }) => index));
}

function weightedDrawablePick() {
    var drawable = getDrawableItems();
    if (drawable.length === 0) return null;
    var weights = drawable.map(function (d) { return getWeightMultiplier(drawWeights[d.item] || 'normal'); });
    var totalWeight = weights.reduce(function (sum, w) { return sum + w; }, 0);
    var r = Math.random() * totalWeight;
    for (var i = 0; i < drawable.length; i++) {
        r -= weights[i];
        if (r <= 0) return drawable[i];
    }
    return drawable[drawable.length - 1];
}

var itemPopoverIndex = -1;

function openItemPopover(index, buttonEl) {
    itemPopoverIndex = index;
    closeItemPopover(true);
    var item = items[index];
    var currentWeight = drawWeights[item] || 'normal';
    var popover = document.createElement('div');
    popover.className = 'item-popover';
    popover.id = 'itemPopover';

    var weightHtml = '';
    for (var wi = 0; wi < WEIGHT_OPTIONS.length; wi++) {
        var opt = WEIGHT_OPTIONS[wi];
        var active = opt.value === currentWeight;
        weightHtml += '<button class="item-popover-item weight-option' + (active ? ' active' : '') + '" data-weight="' + opt.value + '">'
            + '<span class="weight-dot">' + (active ? '\u25cf' : '\u00b7') + '</span>'
            + '<span>' + opt.label + '</span>'
            + '</button>';
    }

    const destinations = { wishlist: '之后想吃', picker: '是啊吃什么', snacks: '饭后加餐' };
    const moveHtml = document.body.classList.contains('teaching-mode') ? '' : '<span class="item-popover-divider"></span><span class="item-popover-label">移动到其他清单</span>'
        + Object.entries(destinations).filter(([section]) => section !== activeSection).map(([section, title]) => `<button class="item-popover-item" data-move-section="${section}">移至${title}</button>`).join('');
    popover.innerHTML = '<button class="item-popover-item" data-action="edit">编辑</button>'
        + '<button class="item-popover-item" data-action="up">上移</button>'
        + '<button class="item-popover-item" data-action="down">下移</button>'
        + (isPickerSection() ? '<span class="item-popover-divider"></span><span class="item-popover-label">抽出权重</span>' + weightHtml : '')
        + '<span class="item-popover-divider"></span>'
        + '<button class="item-popover-item item-popover-danger" data-action="delete">删除</button>'
        + moveHtml;

    document.body.appendChild(popover);

    var btnRect = buttonEl.getBoundingClientRect();
    var popoverRect = popover.getBoundingClientRect();
    var popoverWidth = popoverRect.width || 144;
    var popoverHeight = popoverRect.height || 140;
    var left = Math.min(btnRect.right - popoverWidth, window.innerWidth - popoverWidth - 8);
    var top = btnRect.bottom + 4;
    if (top + popoverHeight > window.innerHeight - 8) {
        top = btnRect.top - popoverHeight - 4;
    }
    popover.style.left = Math.max(8, left) + 'px';
    popover.style.top = Math.max(8, top) + 'px';

    popover.addEventListener('click', function (e) {
        const moveButton = e.target.closest('[data-move-section]');
        if (moveButton) {
            e.stopPropagation();
            window.moveItemToSection(index, moveButton.dataset.moveSection);
            return;
        }
        var actionBtn = e.target.closest('[data-action]');
        var weightBtn = e.target.closest('[data-weight]');
        if (actionBtn) {
            var action = actionBtn.dataset.action;
            if (action === 'edit') { closeItemPopover(); startEdit(index); return; }
            if (action === 'up' || action === 'down') {
                const group = buildGroups().find(group => group.category === getItemCategory(items[index]));
                const position = group.items.findIndex(entry => entry.index === index);
                const target = group.items[position + (action === 'up' ? -1 : 1)];
                closeItemPopover();
                if (target && moveItemWithinCategory(index, target.index, action === 'down')) { render(); markListChanged(); }
                return;
            }
            if (action === 'delete') {
                closeItemPopover();
                cancelPick();
                items.splice(index, 1);
                sortItems(false);
                suppressNextListAnimation = true;
                render();
                if (document.body.classList.contains('teaching-mode')) setTeachingStep(teachingStep);
                markListChanged();
                return;
            }
        }
        if (weightBtn) {
            var w = weightBtn.dataset.weight;
            var newWeights = {};
            var wk = Object.keys(drawWeights);
            for (var wi = 0; wi < wk.length; wi++) newWeights[wk[wi]] = drawWeights[wk[wi]];
            if (w === 'normal') { delete newWeights[item]; } else { newWeights[item] = w; }
            drawWeights = newWeights;
            saveDrawWeights(drawWeights);
            closeItemPopover();
            render();
        }
    });

    setTimeout(function () { popover.classList.add('show'); }, 0);
}

function closeItemPopover(skipState) {
    var popover = document.getElementById('itemPopover');
    if (popover) popover.remove();
    if (!skipState) itemPopoverIndex = -1;
}

function addDrawHistory(item) {
    if (!item || isTeachingStorageActive()) return;
    clearUndoImportState();
    drawHistory = [item, ...drawHistory].slice(0, 30);
    saveDrawHistory(drawHistory);
    renderDrawHistory();
}

function deleteDrawHistoryItem(index) {
    drawHistory.splice(index, 1);
    saveDrawHistory(drawHistory);
    renderDrawHistory();
}

function clearDrawHistory() {
    drawHistory = [];
    saveDrawHistory(drawHistory);
    renderDrawHistory();
}

var statsShowPick = true;
var statsShowEaten = true;
// 统计页排序：key 为 'pick' 或 'eaten'，固定按次数从高到低，不提供升序
var statsSortKey = 'pick';

function renderStats() {
    var body = document.querySelector('.stats-body');
    if (!body) return;

    if (items.length === 0) {
        body.innerHTML = '<p class="stats-placeholder">还没有项目，先添加一些再来看统计吧</p>';
        return;
    }

    var sorted = items.map(function (item, i) {
        var displayName = getItemNameInCategory(item, getItemCategory(item));
        return { name: displayName, pick: pickCounts[item] || 0, eaten: eatenCounts[item] || 0, index: i };
    }).sort(function (a, b) {
        var diff = b[statsSortKey] - a[statsSortKey];
        // 次数相同时按名称排，保证顺序稳定
        return diff || a.name.localeCompare(b.name, 'zh-CN');
    });

    var maxVal = 1;
    for (var i = 0; i < sorted.length; i++) {
        var v = 0;
        if (statsShowPick && sorted[i].pick > v) v = sorted[i].pick;
        if (statsShowEaten && sorted[i].eaten > v) v = sorted[i].eaten;
        if (v > maxVal) maxVal = v;
    }

    function sortHeader(key, label, visible) {
        // 只有「从高到低」一种排法，所以箭头恒定是 ↓，选中与否只看 .active 的颜色。
        // 按钮上不挂列名类：pick 是主页「抽一个」按钮的全局类，button.pick 的权重 (0,1,1)
        // 高于 .stats-sort-btn (0,1,0)，会被它整个接管，列名只放在 data-key 里。
        // tabindex="-1"：这两个按钮不进 Tab 顺序，键盘 Tab 只在页面里切换别的东西。
        var cls = 'stats-sort-btn' + (statsSortKey === key ? ' active' : '');
        // 该列被取消勾选时不显示数字，按它排序看不出顺序，所以直接禁用
        return '<button type="button" class="' + cls + '" data-key="' + key + '" tabindex="-1"'
            + ' title="按' + label + '从高到低排序"' + (visible ? '' : ' disabled') + '>↓</button>';
    }

    var html = '<div class="stats-chart">'
        + '<div class="stats-head">'
        + '<span class="stats-head-spacer"></span>'
        + '<span class="stats-head-gap"></span>'
        + sortHeader('pick', '抽取次数', statsShowPick)
        + sortHeader('eaten', '就餐次数', statsShowEaten)
        + '</div>';
    for (var i = 0; i < sorted.length; i++) {
        var entry = sorted[i];
        html += '<div class="stats-row">'
            + '<span class="stats-item-name">' + escapeHtml(entry.name) + '</span>'
            + '<span class="stats-bar-wrap">';

        if (statsShowPick && statsShowEaten) {
            var pickW = maxVal > 0 ? Math.max(2, Math.round(entry.pick / maxVal * 100)) : 0;
            var eatenW = maxVal > 0 ? Math.max(2, Math.round(entry.eaten / maxVal * 100)) : 0;
            if (entry.pick >= entry.eaten) {
                html += '<span class="stats-bar stats-bar-pick" style="width:' + pickW + '%"></span>'
                    + '<span class="stats-bar stats-bar-eaten" style="width:' + eatenW + '%"></span>';
            } else {
                html += '<span class="stats-bar stats-bar-eaten" style="width:' + eatenW + '%"></span>'
                    + '<span class="stats-bar stats-bar-pick" style="width:' + pickW + '%"></span>';
            }
        } else if (statsShowPick) {
            var pw = maxVal > 0 ? Math.max(2, Math.round(entry.pick / maxVal * 100)) : 0;
            html += '<span class="stats-bar stats-bar-pick" style="width:' + pw + '%"></span>';
        } else if (statsShowEaten) {
            var ew = maxVal > 0 ? Math.max(2, Math.round(entry.eaten / maxVal * 100)) : 0;
            html += '<span class="stats-bar stats-bar-eaten" style="width:' + ew + '%"></span>';
        } else {
            html += '<span class="stats-bar" style="width:0"></span>';
        }

        html += '</span>'
            + '<span class="stats-item-count">' + (statsShowPick ? entry.pick : '') + '</span>'
            + '<span class="stats-item-eaten">' + (statsShowEaten ? entry.eaten : '') + '</span>'
            + '</div>';
    }
    html += '</div>';

    body.innerHTML = html;

    // body 每次都是整块重建，表头按钮要重新绑定
    body.querySelectorAll('.stats-sort-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            // 点已选中的列不做切换，只是保持原样
            statsSortKey = this.dataset.key;
            renderStats();
        });
    });
}

function renderDrawHistory() {
    const panel = document.getElementById('drawHistoryPanel');
    const list = document.getElementById('drawHistoryList');
    const clearBtn = document.getElementById('clearDrawHistoryBtn');
    const toggleBtn = document.getElementById('toggleDrawHistoryBtn');
    if (!panel || !list || !clearBtn || !toggleBtn) return;
    panel.classList.toggle('empty', drawHistory.length === 0);
    panel.classList.toggle('collapsed', drawHistoryCollapsed);
    clearBtn.disabled = drawHistory.length === 0;
    toggleBtn.textContent = drawHistoryCollapsed ? '展开' : '折叠';
    toggleBtn.title = drawHistoryCollapsed ? '展开抽取历史' : '折叠抽取历史';
    if (drawHistory.length === 0) {
        list.innerHTML = '<li class="draw-history-empty">暂无历史</li>';
        return;
    }
    list.innerHTML = drawHistory.map((item, index) => `
<li class="draw-history-item">
  <span>${escapeHtml(getItemDisplay(item))}</span>
  <button class="delete-history-btn" data-index="${index}" title="删除这条历史">×</button>
</li>`).join('');
    list.querySelectorAll('.delete-history-btn').forEach(btn => {
        btn.addEventListener('click', function () {
            deleteDrawHistoryItem(parseInt(this.dataset.index));
        });
    });
}

function toggleDrawHistory() {
    drawHistoryCollapsed = !drawHistoryCollapsed;
    renderDrawHistory();
}

function areAllDrawCategoriesEnabled() {
    const categories = getAllCategories();
    return categories.length === 0 || categories.every(category => isCategoryDrawEnabled(category));
}

function updateDrawScopeAllButton() {
    const btn = document.getElementById('drawScopeAllBtn');
    if (!btn) return;
    const allEnabled = areAllDrawCategoriesEnabled();
    btn.classList.toggle('active', allEnabled);
    btn.textContent = '全选';
    btn.title = allEnabled ? '点击后全不选抽取范围' : '点击后全选抽取范围';
}

function toggleAllDrawCategories() {
    cancelPick();
    const categories = getAllCategories();
    if (categories.length === 0) return;
    uncheckedCategories = areAllDrawCategoriesEnabled() ? [...categories] : [];
    saveUncheckedCategories(uncheckedCategories);
    render();
}

function toggleCategoryDrawEnabled(category) {
    cancelPick();
    if (isCategoryDrawEnabled(category)) {
        uncheckedCategories.push(category);
    } else {
        uncheckedCategories = uncheckedCategories.filter(item => item !== category);
    }
    saveUncheckedCategories(uncheckedCategories);
    render();
}

function isCategoryCollapsed(category) {
    return listSearchQuery ? searchCollapsedCategories.has(category) : collapsedCategories.includes(category);
}

function setListSearchQuery(value) {
    listSearchQuery = value.trim().toLowerCase();
    searchCollapsedCategories.clear();
}

function collapseCategoryWithAnimation(category, afterCollapse) {
    const rows = document.querySelectorAll(`li.item-row[data-category="${CSS.escape(category)}"]`);
    if (rows.length === 0) {
        afterCollapse();
        return;
    }
    const section = activeSection;
    rows.forEach(row => row.classList.add('collapsing'));
    setTimeout(() => { if (section === activeSection) afterCollapse(); }, 160);
}

function toggleCategory(category) {
    if (listSearchQuery) {
        if (searchCollapsedCategories.has(category)) searchCollapsedCategories.delete(category);
        else searchCollapsedCategories.add(category);
        render();
        return;
    }
    if (!isCategoryCollapsed(category)) {
        collapseCategoryWithAnimation(category, () => {
            collapsedCategories.push(category);
            if (autoExpandedCategory === category) {
                autoExpandedCategory = '';
            }
            saveCollapsedCategories(collapsedCategories);
            render();
        });
        return;
    }

    collapsedCategories = collapsedCategories.filter(item => item !== category);
    if (autoExpandedCategory === category) {
        autoExpandedCategory = '';
    }
    saveCollapsedCategories(collapsedCategories);
    categoriesToAnimate.add(category);
    render();
}

function expandCategory(category) {
    if (listSearchQuery) return searchCollapsedCategories.delete(category);
    if (!isCategoryCollapsed(category)) return false;
    collapsedCategories = collapsedCategories.filter(item => item !== category);
    saveCollapsedCategories(collapsedCategories);
    return true;
}

function collapseCategory(category) {
    if (listSearchQuery) {
        const changed = !searchCollapsedCategories.has(category);
        searchCollapsedCategories.add(category);
        return changed;
    }
    if (isCategoryCollapsed(category)) return false;
    collapsedCategories.push(category);
    saveCollapsedCategories(collapsedCategories);
    return true;
}

function collapseAutoExpandedCategory() {
    if (!autoExpandedCategory) return false;
    const changed = collapseCategory(autoExpandedCategory);
    autoExpandedCategory = '';
    return changed;
}

function clearResultMotion() {
    const resultEl = document.getElementById('result');
    resultEl.querySelectorAll('.drawing-reel-track').forEach(track => {
        const center = track.dataset.center;
        track.getAnimations().forEach(animation => animation.cancel());
        if (center && drawStage === 'result') renderDrawReel(center);
    });
    resultEl.querySelectorAll('.result-exit').forEach(element => element.remove());
    const current = resultEl.querySelector('.result-text');
    if (current) {
        current.classList.remove('rolling', 'settling');
        current.style.removeProperty('animation-duration');
        current.style.removeProperty('--trail-alpha');
        current.style.removeProperty('--roll-distance');
    }
}

function setResultText(text, shouldRoll = false, duration = 120, motion = {}) {
    latestResultText = text;
    const resultEl = document.getElementById('result');
    if (motion.reel) {
        renderDrawReel(text, shouldRoll ? duration : 0, motion);
        return;
    }
    const previousElement = resultEl.querySelector('.result-text');
    const previous = previousElement?.textContent;
    const previousAlreadyLeaving = previousElement?.classList.contains('rolling');
    resultEl.replaceChildren();
    if (resultHidden) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (shouldRoll && !reducedMotion && previous && previous !== text && !previousAlreadyLeaving) {
        const outgoing = document.createElement('span');
        outgoing.className = 'result-exit';
        outgoing.textContent = previous;
        outgoing.setAttribute('aria-hidden', 'true');
        outgoing.style.animationDuration = `${Math.min(duration, 160)}ms`;
        outgoing.addEventListener('animationend', () => outgoing.remove(), { once: true });
        resultEl.appendChild(outgoing);
    }
    const textEl = document.createElement('span');
    textEl.className = 'result-text';
    textEl.textContent = text;
    if (shouldRoll && !reducedMotion) {
        const strength = Math.max(0, Math.min(1, motion.strength ?? 1));
        textEl.classList.add(motion.settle ? 'settling' : 'rolling');
        textEl.style.animationDuration = `${duration}ms`;
        textEl.style.setProperty('--trail-alpha', (strength * 0.3).toFixed(3));
        textEl.style.setProperty('--roll-distance', `${Math.round(20 + strength * 30)}px`);
    }
    resultEl.appendChild(textEl);
}

let drawStage = 'idle';
let idleReelTimer = null;
let idleReelCenter = '';
let idleReelNext = '';
let idleReelPrevious = '';
let idleReelSignature = '';

function setDrawStage(stage) {
    drawStage = stage;
    const actions = document.getElementById('drawActions');
    actions.dataset.state = stage;
    document.getElementById('resultFrame').dataset.state = stage;
    const split = stage === 'result';
    const button = document.getElementById('pickBtn');
    button.textContent = split ? '再来一次' : stage === 'drawing' ? '抽取中…' : '抽一个';
    const confirm = document.getElementById('toggleResultBtn');
    // 保留此内联状态供教学步骤和清单切换保存读取，视觉由父级状态控制。
    confirm.style.display = split ? 'inline-block' : 'none';
    confirm.tabIndex = split ? 0 : -1;
    confirm.setAttribute('aria-hidden', String(!split));
}

function stopIdleReel() {
    clearTimeout(idleReelTimer);
    idleReelTimer = null;
    document.querySelector('#result .idle-reel-track:not(.drawing-reel-track)')?.getAnimations().forEach(animation => animation.cancel());
}

function randomReelItem(candidates, exclude = []) {
    if (!candidates.length) return '';
    // 只抽展示索引，不调用正式抽取或统计；候选数组每次刷新时生成一次。
    let choice = candidates[Math.floor(Math.random() * candidates.length)];
    if (candidates.length > exclude.length) {
        for (let retry = 0; retry < 6 && exclude.includes(choice); retry++) choice = candidates[Math.floor(Math.random() * candidates.length)];
    }
    if (exclude.includes(choice)) choice = candidates.find(item => !exclude.includes(item)) || candidates.find(item => item !== exclude[exclude.length - 1]) || choice;
    return choice;
}

function renderDrawReel(center, duration = 0, motion = {}) {
    const result = document.getElementById('result');
    const candidates = getDrawableItems().map(entry => getItemDisplay(entry.item));
    const currentTrack = result.querySelector('.idle-reel-track');
    const previous = currentTrack?.dataset.center || currentTrack?.querySelector('[data-slot="0"]')?.textContent || center;
    const previousAbove = currentTrack?.querySelector('[data-slot="-1"]')?.textContent || randomReelItem(candidates, [previous]);
    const below = motion.nextText ?? randomReelItem(candidates, [previous, center]);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const moving = duration > 0 && !reduced;
    const track = document.createElement('div');
    track.className = 'idle-reel-track drawing-reel-track';
    track.dataset.center = center;
    const texts = moving ? [previousAbove, previous, center, below] : [motion.previousText ?? (previous === center ? previousAbove : randomReelItem(candidates, [center])), center, motion.nextText ?? (previous === center ? currentTrack?.querySelector('[data-slot="1"]')?.textContent || below : below)];
    texts.forEach((text, index) => {
        const row = document.createElement('div');
        row.className = 'idle-reel-row';
        row.dataset.slot = String(index - (moving ? 2 : 1));
        row.textContent = text;
        row.title = text;
        track.appendChild(row);
    });
    result.replaceChildren(track);
    if (moving) {
        track.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-40px)' }], {
            duration, easing: motion.settle ? 'cubic-bezier(.15,.65,.3,1)' : 'linear', fill: 'forwards'
        });
    }
}

function refreshIdleReel(force = false, startText = '', neighbors = null) {
    if (!isPickerSection() || drawStage !== 'idle' || document.hidden) { stopIdleReel(); return; }
    const candidates = getDrawableItems().map(entry => getItemDisplay(entry.item));
    const signature = JSON.stringify([activeSection, document.body.classList.contains('teaching-mode'), candidates]);
    if (signature !== idleReelSignature) { idleReelSignature = signature; idleReelCenter = ''; force = true; }
    const result = document.getElementById('result');
    if (!force && idleReelTimer !== null && result.querySelector('.idle-reel-track')) return;
    stopIdleReel();
    resultHidden = false;
    result.classList.remove('hidden-result');
    if (!candidates.length) {
        setResultText(items.length ? '请选择参与抽取的类别' : '先添加几个想吃的');
        return;
    }
    idleReelCenter = candidates.includes(startText) ? startText : candidates.includes(idleReelCenter) ? idleReelCenter : randomReelItem(candidates);
    idleReelPrevious = neighbors?.previous || randomReelItem(candidates, [idleReelCenter]);
    idleReelNext = neighbors?.next || randomReelItem(candidates, [idleReelPrevious, idleReelCenter]);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const paint = () => {
        latestResultText = idleReelCenter;
        const track = document.createElement('div');
        track.className = 'idle-reel-track';
        const afterNext = randomReelItem(candidates, [idleReelCenter, idleReelNext]);
        [idleReelPrevious, idleReelCenter, idleReelNext, afterNext].forEach((text, index) => {
            const row = document.createElement('div');
            row.className = 'idle-reel-row';
            row.dataset.slot = String(index - 1);
            row.textContent = text;
            row.title = text;
            track.appendChild(row);
        });
        result.replaceChildren(track);
        if (reduced || candidates.length === 1) return;
        // 一次只移动一行。完成后丢掉最上行并补一个随机新项，中心位置无跳变。
        track.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-40px)' }], { duration: 1800, easing: 'linear', fill: 'forwards' });
        idleReelTimer = setTimeout(() => {
            idleReelPrevious = idleReelCenter;
            idleReelCenter = idleReelNext;
            idleReelNext = afterNext;
            paint();
        }, 1800);
    };
    paint();
}

function showResultConfirm() {
    stopIdleReel();
    setDrawStage('result');
    const toggleBtn = document.getElementById('toggleResultBtn');
    toggleBtn.disabled = document.body.classList.contains('teaching-mode') && teachingStep !== 6;
}

function hideResultConfirm() {
    setDrawStage('idle');
}

function clearPickHighlight() {
    document.querySelectorAll('li.highlight').forEach(el => el.classList.remove('highlight'));
}

function toggleResult() {
    const resumeFrom = drawStage === 'result' ? latestResultText : '';
    const track = document.querySelector('#result .idle-reel-track');
    const neighbors = resumeFrom && track ? {
        previous: track.querySelector('[data-slot="-1"]')?.textContent,
        next: track.querySelector('[data-slot="1"]')?.textContent
    } : null;
    stopIdleReel();
    resultHidden = true;
    const resultEl = document.getElementById('result');
    resultEl.textContent = '';
    resultEl.classList.add('hidden-result');
    latestResultText = '';
    hideResultConfirm();
    clearPickHighlight();
    if (document.body.classList.contains('teaching-mode') && teachingStep === 6) {
        teachingConfirmDone = true;
        document.getElementById('teachingNextBtn')?.classList.add('teaching-highlight');
        updateTeachingNextState();
    }
    refreshIdleReel(true, resumeFrom, neighbors);
}

function showExportReminder() {
    if (undoImportState) return;
    const reminder = document.getElementById('exportReminder');
    if (!reminder) return;
    reminder.classList.add('show');
    clearTimeout(exportReminderTimer);
    exportReminderTimer = setTimeout(() => reminder.classList.remove('show'), 2600);
}

function showToast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2000);
}

function updateExportStatus() {
    const status = document.getElementById('exportStatus');
    if (!status) return;
    status.textContent = hasUnsavedExport ? '未保存' : '已保存';
    status.classList.toggle('dirty', hasUnsavedExport);
    status.classList.toggle('clean', !hasUnsavedExport);
}

function markListChanged() {
    hasUnsavedExport = true;
    updateExportStatus();
    showExportReminder();
}

function markListExported() {
    hasUnsavedExport = false;
    updateExportStatus();
    const reminder = document.getElementById('exportReminder');
    if (reminder) reminder.classList.remove('show');
}

function showImportUndoPrompt() {
    document.getElementById('exportReminder')?.classList.remove('show');
    document.getElementById('importUndoPrompt')?.classList.add('show');
}

function hideImportUndoPrompt() {
    document.getElementById('importUndoPrompt')?.classList.remove('show');
}

function clearUndoImportState() {
    undoImportState = null;
    hideImportUndoPrompt();
}

function createImportUndoSnapshot() {
    return {
        items: [...items],
        categoryOrder: [...categoryOrder],
        collapsedCategories: [...collapsedCategories],
        uncheckedCategories: [...uncheckedCategories],
        hasUnsavedExport,
        listSearchQuery,
        newItemsUntilNextDraw: [...newItemsUntilNextDraw]
    };
}

function undoImport() {
    if (!undoImportState) return;
    cancelPick();
    items = [...undoImportState.items];
    categoryOrder = [...undoImportState.categoryOrder];
    collapsedCategories = [...undoImportState.collapsedCategories];
    uncheckedCategories = [...undoImportState.uncheckedCategories];
    hasUnsavedExport = undoImportState.hasUnsavedExport;
    setListSearchQuery(undoImportState.listSearchQuery);
    newItemsUntilNextDraw = new Set(undoImportState.newItemsUntilNextDraw || []);
    undoImportState = null;
    document.getElementById('listSearchInput').value = listSearchQuery;
    hideImportUndoPrompt();
    saveItems(items);
    saveCategoryOrder(categoryOrder);
    saveCollapsedCategories(collapsedCategories);
    saveUncheckedCategories(uncheckedCategories);
    updateExportStatus();
    render();
}

function createExportBlob() {
    const data = { ...FoodData.exportData(items, categoryOrder), exportedAt: new Date().toISOString() };
    return new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
}

function downloadExportFile(filename) {
    const url = URL.createObjectURL(createExportBlob());
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function exportListFile() {
    downloadExportFile(activeSection + '-list.json');
    markListExported();
}

function backupBeforeImport() {
    // 导入前的旧列表只暂存在浏览器内，用于抽取前撤回；不再自动下载备份文件。
}

function parseImportData(text) {
    return FoodData.parseImport(text);
}

function getImportSummary(importData) {
    const seenCurrent = new Set(items.map(item => item.trim().toLowerCase()));
    const seenImport = new Set();
    const newItems = [];
    let duplicateCount = 0;

    importData.items.forEach(item => {
        const key = item.trim().toLowerCase();
        if (seenCurrent.has(key) || seenImport.has(key)) {
            duplicateCount++;
            return;
        }
        seenImport.add(key);
        newItems.push(item);
    });

    const newCategories = [...new Set(newItems.map(getItemCategory))];
    return {
        total: importData.items.length,
        newItems,
        newCount: newItems.length,
        duplicateCount,
        newCategories,
        categoryCount: newCategories.length
    };
}

function formatImportDialogHtml(summary) {
    const categoryText = summary.categoryCount > 0 ? summary.newCategories.join('、') : '无新增类别';
    return `将导入 <strong>${summary.total} 项</strong>。<br>` +
        `合并导入预计新增 <strong>${summary.newCount} 项</strong>，跳过重复 <strong>${summary.duplicateCount} 项</strong>，涉及 <strong>${summary.categoryCount} 个类别</strong>。<br>` +
        `<span class="import-preview-categories">${escapeHtml(categoryText)}</span><br>` +
        '请选择导入方式。';
}

function openImportDialog(importData) {
    pendingImportData = importData;
    resetImportDialogActions();
    document.getElementById('importDialogText').innerHTML = formatImportDialogHtml(getImportSummary(importData));
    document.getElementById('importDialogOverlay').classList.add('show');
}

function formatImportResultToast(summary, mode) {
    if (mode === 'overwrite') return `覆盖导入完成：共 ${summary.total} 项`;
    if (summary.newCount === 0) return `没有新增项目，已跳过重复 ${summary.duplicateCount} 项`;
    return `导入完成：新增 ${summary.newCount} 项，跳过重复 ${summary.duplicateCount} 项，涉及 ${summary.categoryCount} 个类别`;
}

function openImportFile() {
    const input = document.getElementById('importFileInput');
    input.value = '';
    input.click();
}

function resetImportDialogActions() {
    const mergeBtn = document.getElementById('mergeImportBtn');
    if (mergeBtn) mergeBtn.disabled = false;
    mergeBtn?.classList.remove('teaching-highlight');
    const overwriteBtn = document.getElementById('overwriteImportBtn');
    if (overwriteBtn) overwriteBtn.disabled = false;
    overwriteBtn?.classList.remove('teaching-highlight');
    const cancelBtn = document.getElementById('cancelImportBtn');
    if (cancelBtn) cancelBtn.disabled = false;
}

function handleImportFile(file) {
    if (!file) return;
    const importSection = activeSection;
    const reader = new FileReader();
    reader.onload = () => {
        if (activeSection !== importSection || isTeachingStorageActive()) { showToast('页面已切换，请在目标清单重新导入'); return; }
        try {
            openImportDialog(parseImportData(String(reader.result || '')));
        } catch (err) {
            alert(err.message || '导入失败，请检查文件格式');
        }
    };
    reader.readAsText(file, 'utf-8');
}

function mergeCategoryOrder(importedOrder) {
    const current = buildGroups().map(group => group.category);
    const merged = [...categoryOrder.filter(category => current.includes(category))];
    importedOrder.forEach(category => {
        if (!merged.includes(category)) merged.push(category);
    });
    current.forEach(category => {
        if (!merged.includes(category)) merged.push(category);
    });
    categoryOrder = merged;
    saveCategoryOrder(categoryOrder);
}

function applyImport(mode) {
    if (!pendingImportData) return;
    const isTeachingMockImport = pendingImportData.teachingMock === true;
    const summary = getImportSummary(pendingImportData);
    undoImportState = createImportUndoSnapshot();
    backupBeforeImport();

    if (mode === 'overwrite') {
        items = [...pendingImportData.items];
        categoryOrder = [...pendingImportData.categoryOrder];
        newItemsUntilNextDraw = new Set();
    } else {
        const updatedCategories = new Set();
        const updatedItems = new Set();
        const seen = new Set(items.map(item => item.trim().toLowerCase()));
        pendingImportData.items.forEach(item => {
            const key = item.trim().toLowerCase();
            if (!seen.has(key)) {
                items.push(item);
                seen.add(key);
                updatedCategories.add(getItemCategory(item));
                updatedItems.add(item);
            }
        });
        mergeCategoryOrder(pendingImportData.categoryOrder);
        categoriesToHighlight = updatedCategories;
        itemsToHighlight = updatedItems;
        newItemsUntilNextDraw = new Set(updatedItems);
    }

    sortItems(false);
    saveItems(items);
    cleanupCollapsedCategories(buildGroups().map(group => group.category));
    pendingImportData = null;
    document.getElementById('importDialogOverlay').classList.remove('show');
    render();
    markListChanged();
    showImportUndoPrompt();
    showToast(formatImportResultToast(summary, mode));
    if (isTeachingMockImport && document.body.classList.contains('teaching-mode') && teachingStep === 7) {
        completeTeachingMockImport();
    }
}

function cancelImport() {
    // 教学第 7 步只能用「合并导入」继续，点遮罩也不能绕过
    if (document.body.classList.contains('teaching-mode') && teachingStep === 7 && !teachingMockImportDone) return;
    pendingImportData = null;
    document.getElementById('importDialogOverlay').classList.remove('show');
    resetImportDialogActions();
}

// ---------- 分享码 ----------

function toBase64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
}

function fromBase64(base64) {
    var bin = atob(base64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
}

function encodeShareCode(plainText) {
    return 'WTE:' + toBase64(plainText);
}

function decodeShareCode(code) {
    var trimmed = (code || '').trim();
    if (trimmed.slice(0, 4).toUpperCase() !== 'WTE:') {
        throw new Error('分享码格式不正确');
    }
    try {
        return fromBase64(trimmed.slice(4));
    } catch (e) {
        throw new Error('分享码解析失败，请检查是否完整复制');
    }
}

function openShareCodeView() {
    var code = encodeShareCode(JSON.stringify(FoodData.exportData(items, categoryOrder)));
    var textarea = document.getElementById('shareCodeViewTextarea');
    textarea.value = code;
    textarea.classList.remove('teaching-empty');
    document.getElementById('shareCodeViewHint').classList.remove('hidden');
    document.getElementById('shareCodeViewNote').classList.remove('show');
    document.getElementById('shareCodeViewCopyBtn').disabled = false;
    document.getElementById('shareCodeViewOverlay').classList.add('show');
    textarea.select();
    try {
        navigator.clipboard.writeText(code).then(function () {
            showToast('已复制到剪贴板');
        }).catch(function () {});
    } catch (e) {}
    markListExported();
}

// 教学第 8 步：沿用主页同一个分享码弹窗，但不真的生成分享码
function openTeachingShareCodeView() {
    var textarea = document.getElementById('shareCodeViewTextarea');
    textarea.value = '';
    document.getElementById('shareCodeViewHint').classList.add('hidden');
    document.getElementById('shareCodeViewNote').classList.add('show');
    document.getElementById('shareCodeViewCopyBtn').disabled = true;
    document.getElementById('shareCodeViewOverlay').classList.add('show');
}

function copyShareCode() {
    var textarea = document.getElementById('shareCodeViewTextarea');
    textarea.select();
    try {
        navigator.clipboard.writeText(textarea.value).then(function () {
            showToast('已复制到剪贴板');
        }).catch(function () { showToast('复制失败，请手动全选复制'); });
    } catch (e) { showToast('复制失败，请手动全选复制'); }
}

function closeShareCodeView() {
    document.getElementById('shareCodeViewOverlay').classList.remove('show');
}

function openShareCodeImport() {
    document.getElementById('shareCodeImportTextarea').value = '';
    document.getElementById('shareCodeImportError').classList.remove('show');
    document.getElementById('shareCodeImportOverlay').classList.add('show');
    setTimeout(function () {
        document.getElementById('shareCodeImportTextarea').focus();
    }, 150);
}

function closeShareCodeImport() {
    document.getElementById('shareCodeImportOverlay').classList.remove('show');
}

function handleShareCodeImport() {
    var errorEl = document.getElementById('shareCodeImportError');
    var raw = document.getElementById('shareCodeImportTextarea').value;
    errorEl.classList.remove('show');
    try {
        var decoded = decodeShareCode(raw);
        closeShareCodeImport();
        openImportDialog(parseImportData(decoded));
    } catch (err) {
        errorEl.textContent = err.message || '导入失败';
        errorEl.classList.add('show');
    }
}

// ---------- 分享码结束 ----------

function getAllCategories() {
    return buildGroups().map(group => group.category);
}

function areAllCategoriesExpanded() {
    const categories = getAllCategories();
    if (categories.length === 0) return true;
    return categories.every(category => !isCategoryCollapsed(category));
}

function updateExpandAllButton() {
    const btn = document.getElementById('expandAllBtn');
    if (!btn) return;
    const allExpanded = areAllCategoriesExpanded();
    btn.textContent = allExpanded ? '全收起' : '全展开';
    btn.title = allExpanded ? '全部收起' : '全部展开';
    updateDrawScopeAllButton();
}

function collapseCategoriesWithAnimation(categories, afterCollapse) {
    const rows = categories.flatMap(category =>
        [...document.querySelectorAll(`li.item-row[data-category="${CSS.escape(category)}"]`)]
    );
    if (rows.length === 0) {
        afterCollapse();
        return;
    }
    rows.forEach(row => row.classList.add('collapsing'));
    const section = activeSection;
    setTimeout(() => { if (section === activeSection) afterCollapse(); }, 160);
}

function toggleAllCategories() {
    const categories = getAllCategories();
    const allExpanded = areAllCategoriesExpanded();
    if (listSearchQuery) {
        searchCollapsedCategories = allExpanded ? new Set(categories) : new Set();
        render();
        return;
    }

    if (allExpanded) {
        collapseCategoriesWithAnimation(categories, () => {
            collapsedCategories = categories;
            saveCollapsedCategories(collapsedCategories);
            render();
        });
    } else {
        collapsedCategories = [];
        saveCollapsedCategories(collapsedCategories);
        render();
    }
}

// 渲染列表
let renamingCategory = '';
function renameCategory(oldCategory, raw) {
    if (!oldCategory) return;
    const overlay = document.getElementById('renameCategoryOverlay');
    const input = document.getElementById('renameCategoryInput');
    if (raw === undefined) {
        renamingCategory = oldCategory;
        document.getElementById('renameCategoryTitle').textContent = `重命名“${oldCategory}”`;
        input.value = oldCategory === UNCATEGORIZED ? '' : oldCategory;
        overlay.classList.add('show');
        input.focus();
        input.select();
        return;
    }
    const nextCategory = normalizeCategory(raw);
    if (!nextCategory || FoodData.validateCategory(nextCategory)) {
        showToast(FoodData.validateCategory(nextCategory) || '请填写类别名称');
        return;
    }
    overlay.classList.remove('show');
    if (nextCategory === oldCategory) return;

    cancelPick();
    items = items.map(item => {
        if (getItemCategory(item) !== oldCategory) return item;
        const name = getItemNameInCategory(item, oldCategory);
        const nextItem = buildItemValue(nextCategory, name);
        moveItemMetadata(item, nextItem);
        return nextItem;
    });

    categoryOrder = categoryOrder.map(category => category === oldCategory ? nextCategory : category);
    collapsedCategories = collapsedCategories.map(category => category === oldCategory ? nextCategory : category);
    uncheckedCategories = uncheckedCategories.map(category => category === oldCategory ? nextCategory : category);
    categoryOrder = [...new Set(categoryOrder)];
    collapsedCategories = [...new Set(collapsedCategories)];
    uncheckedCategories = [...new Set(uncheckedCategories)];
    sortItems(false);
    saveItems(items);
    saveCategoryOrder(categoryOrder);
    saveCollapsedCategories(collapsedCategories);
    saveUncheckedCategories(uncheckedCategories);
    render();
    markListChanged();
}

function render() {
    refreshIdleReel();
    if (typeof window.refreshSectionHeading === 'function') window.refreshSectionHeading();
    const list = document.getElementById('list');
    const count = document.getElementById('count');
    const skipListAnimation = suppressNextListAnimation;
    const animateCategories = new Set(categoriesToAnimate);
    const highlightCategories = new Set(categoriesToHighlight);
    const highlightItems = new Set(itemsToHighlight);
    const highlightPickedItem = pickedItemIndex;
    const highlightPickedCat = pickedCategory;
    categoriesToAnimate.clear();
    categoriesToHighlight.clear();
    itemsToHighlight.clear();
    pickedItemIndex = -1;
    pickedCategory = '';
    suppressNextListAnimation = false;
    count.textContent = `共 ${items.length} 项`;

    if (items.length === 0) {
        list.innerHTML = '<div class="empty"><strong>还没有项目</strong><span>先添加几个选项，或点击“导入JSON”使用别人分享的列表。</span></div>';
        updateExpandAllButton();
        return;
    }

    let groups = buildGroups();
    if (listSearchQuery) {
        groups = groups
            .map(group => ({
                ...group,
                items: group.items.filter(({ item }) => item.toLowerCase().includes(listSearchQuery))
            }))
            .filter(group => group.items.length > 0);
    }

    if (groups.length === 0) {
        list.innerHTML = '<div class="empty"><strong>没有搜索结果</strong><span>换个关键词试试。</span></div>';
        updateExpandAllButton();
        return;
    }

    list.innerHTML = groups.map(group => {
        const collapsed = isCategoryCollapsed(group.category);
        const drawEnabled = isCategoryDrawEnabled(group.category);
        return `
<li class="category${collapsed ? ' collapsed' : ''}${drawEnabled ? '' : ' draw-disabled'}${highlightCategories.has(group.category) ? ' import-highlight' : ''}${group.category === highlightPickedCat ? ' highlight' : ''}" draggable="true" data-category="${escapeAttribute(group.category)}">
  <span class="drag-handle" title="拖动调整分类顺序">⠿</span>
  <span class="category-arrow">${collapsed ? '▶' : '▼'}</span>
  <span class="category-title">${escapeHtml(group.category)}<span class="pick-count">${isPickerSection() && getCategoryPickTotal(group.items) > 0 ? ` 抽中${getCategoryPickTotal(group.items)}次` : ''}</span></span>
  <label class="category-draw-scope picker-only" title="是否纳入抽取范围">
    <input class="category-draw-checkbox" type="checkbox" data-category="${escapeAttribute(group.category)}" ${drawEnabled ? 'checked' : ''}>
    <span>抽取</span>
  </label>
  <button class="rename-category-btn" data-category="${escapeAttribute(group.category)}" title="重命名分类">改名</button>
  <span class="category-count">${group.items.length} 项</span>
</li>
${collapsed ? '' : group.items.map(({ item, index }) => {
        const skipItemAnimation = skipListAnimation || !animateCategories.has(group.category);
        return `
<li class="item-row${skipItemAnimation ? ' no-enter-animation' : ''}${drawEnabled ? '' : ' draw-disabled'}${highlightItems.has(item) ? ' import-highlight' : ''}${index === highlightPickedItem ? ' highlight' : ''}" draggable="true" data-index="${index}" data-category="${escapeAttribute(group.category)}">
  <span class="drag-handle item-drag-handle" title="拖动调整项目顺序">⠿</span>
  <span class="item-text">${escapeHtml(getItemNameInCategory(item, group.category))}${isPickerSection() ? `<span class="pick-count">${formatPickCount(item)}</span>` : ''}</span>
	  <button class="item-more-btn" data-index="${index}" title="更多操作">⋯</button>
</li>
      `; }).join('')}
      `;
    }).join('');

    // 绑定分类展开/收起事件
    list.querySelectorAll('.category').forEach(category => {
        category.addEventListener('click', function (e) {
            if (e.target.closest('.category-draw-scope')) return;
            if (this.classList.contains('drag-click-skip')) {
                this.classList.remove('drag-click-skip');
                return;
            }
            toggleCategory(this.dataset.category);
        });
    });

    // 绑定抽取范围勾选事件
    list.querySelectorAll('.category-draw-checkbox').forEach(checkbox => {
        checkbox.addEventListener('click', function (e) {
            e.stopPropagation();
        });
        checkbox.addEventListener('change', function (e) {
            e.stopPropagation();
            toggleCategoryDrawEnabled(this.dataset.category);
        });
    });

    // 绑定分类重命名事件
    list.querySelectorAll('.rename-category-btn').forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            renameCategory(this.dataset.category);
        });
    });

    // 绑定更多操作事件
    list.querySelectorAll('.item-more-btn').forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            var idx = parseInt(this.dataset.index);
            if (itemPopoverIndex === idx) { closeItemPopover(); return; }
            openItemPopover(idx, this);
        });
    });

    updateExpandAllButton();
}

function getCategoryPickTotal(categoryItems) {
    return categoryItems.reduce((sum, { item }) => sum + (pickCounts[item] || 0), 0);
}

function formatPickCount(item) {
    if (newItemsUntilNextDraw.has(item)) return '<span class="new-item-mark"> 新增</span>';
    var parts = [];
    var pickCount = pickCounts[item] || 0;
    var eatenCount = eatenCounts[item] || 0;
    if (pickCount > 0) parts.push('抽中' + pickCount + '次');
    if (eatenCount > 0) parts.push('吃过' + eatenCount + '次');
    return parts.length > 0 ? ' ' + parts.join(' ') : '';
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function escapeAttribute(str) {
    return escapeHtml(str).replace(/"/g, '&quot;');
}

function getItemNameInCategory(item, category) {
    return FoodData.splitItem(item).name;
}

// 保留已有项目原样；新项目由“类别 + 名称”输入框决定是否带分类
function formatItemName(item) {
    return item.trim();
}

function formatAllItems() {
    sortItems(false);
}

function normalizeCategory(raw) {
    return FoodData.normalizeCategory(raw);
}

function normalizeName(raw) {
    return FoodData.normalizeName(raw);
}

function buildItemValue(category, name) {
    return FoodData.buildItem(category, name);
}

function isCategoryInputInvalid(categoryInput) {
    const raw = categoryInput.value.trim();
    if (!raw) return false;
    const normalized = normalizeCategory(raw);
    return Boolean(FoodData.validateCategory(raw));
}

function setCategoryInvalidState(categoryInput, invalid, flash = false) {
    const group = categoryInput.closest('.item-input-group');
    const hint = group?.querySelector('.category-format-hint') || categoryInput.closest('#sharedComposer')?.querySelector('.category-format-hint');
    const submitBtn = group?.parentElement?.querySelector('button.primary');
    group?.classList.toggle('category-format-invalid', invalid);
    categoryInput.classList.toggle('duplicate-warn', invalid && flash);
    if (submitBtn) submitBtn.disabled = invalid;
    if (flash) {
        hint?.classList.remove('category-format-flash');
        void hint?.offsetWidth;
        hint?.classList.add('category-format-flash');
        setTimeout(() => {
            categoryInput.classList.remove('duplicate-warn');
            hint?.classList.remove('category-format-flash');
        }, 1500);
    }
}

function updateCategoryValidity(categoryInput, flash = false) {
    const invalid = isCategoryInputInvalid(categoryInput);
    setCategoryInvalidState(categoryInput, invalid, flash);
    return !invalid;
}

function showCategoryFormatError(categoryInput) {
    setCategoryInvalidState(categoryInput, true, true);
}

function validateCategoryInput(categoryInput) {
    const raw = categoryInput.value.trim();
    const normalized = normalizeCategory(raw);
    if (!raw) {
        categoryInput.value = '';
        setCategoryInvalidState(categoryInput, false);
        return '';
    }
    if (FoodData.validateCategory(raw)) {
        if (raw === normalized) categoryInput.value = normalized;
        showCategoryFormatError(categoryInput);
        categoryInput.focus();
        return null;
    }
    categoryInput.value = normalized;
    setCategoryInvalidState(categoryInput, false);
    return normalized;
}

function validateNameInput(input) {
    const error = FoodData.validateName(input.value);
    input.setCustomValidity(error);
    if (error) { input.reportValidity(); input.focus(); return false; }
    return true;
}

function addValueToItems(categoryInput, nameInput) {
    const category = validateCategoryInput(categoryInput);
    if (category === null) return false;
    const name = normalizeName(nameInput.value);
    categoryInput.value = category;
    nameInput.setCustomValidity('');
    if (!validateNameInput(nameInput)) return false;

    const val = buildItemValue(category, name);

    // 防重复检查
    if (isDuplicateItem(val)) {
        warnDuplicate(nameInput);
        return false;
    }

    insertItemByTime(val);
    sortItems(false);
    categoryInput.value = '';
    nameInput.value = '';
    categoryInput.focus();
    categoriesToAnimate.add(getItemCategory(val));
    render();
    if (document.body.classList.contains('teaching-mode')) {
        setTeachingStep(teachingStep);
    }
    markListChanged();
    return true;
}

// 添加（含防重复）
function addItem() {
    if (sectionLoadErrors.has(activeSection)) { showToast(sectionLoadErrors.get(activeSection)); return; }
    addValueToItems(document.getElementById('categoryInput'), document.getElementById('itemInput'));
}

// 按分类顺序重排，保留类内手动顺序
function sortItems(shouldRender = true) {
    cancelPick();
    const groups = buildGroups();
    syncCategoryOrder(groups);
    items = flattenGroups(groups);
    saveItems(items);
    if (shouldRender) render();
}

// 简单防重复：忽略大小写，并去掉首尾空格
function isDuplicateItem(val, ignoreIndex = -1) {
    const normalized = val.trim().toLowerCase();
    return items.some((item, i) => i !== ignoreIndex && item.trim().toLowerCase() === normalized);
}

function warnDuplicate(input) {
    input.classList.add('duplicate-warn');
    const oldPlaceholder = input.placeholder;
    input.placeholder = '该项已存在，请勿重复添加';
    input.value = '';
    setTimeout(() => {
        input.classList.remove('duplicate-warn');
        input.placeholder = oldPlaceholder || '输入待抽项目，回车添加';
    }, 1500);
    input.focus();
}

function splitItemForEdit(item) {
    const category = getItemCategory(item);
    return {
        category: category === UNCATEGORIZED ? '' : category,
        name: getItemNameInCategory(item, category)
    };
}

function moveItemMetadata(oldItem, nextItem) {
    if (oldItem === nextItem || !isPickerSection() || isTeachingStorageActive()) return;
    for (const counts of [pickCounts, eatenCounts]) {
        if (Object.hasOwn(counts, oldItem)) {
            counts[nextItem] = (Number(counts[nextItem]) || 0) + (Number(counts[oldItem]) || 0);
            delete counts[oldItem];
        }
    }
    if (Object.hasOwn(drawWeights, oldItem)) {
        drawWeights[nextItem] = drawWeights[oldItem];
        delete drawWeights[oldItem];
    }
    savePickCounts(pickCounts);
    saveEatenCounts(eatenCounts);
    saveDrawWeights(drawWeights);
}

function saveEdit(index) {
    const row = document.querySelector(`li.item-row[data-index="${index}"]`);
    if (!row) return;
    const categoryInput = row.querySelector('.category-input');
    const nameInput = row.querySelector('.name-input');
    if (!categoryInput || !nameInput) return;

    const category = validateCategoryInput(categoryInput);
    if (category === null) return;
    const name = normalizeName(nameInput.value);
    nameInput.setCustomValidity('');
    if (!validateNameInput(nameInput)) return;

    const val = buildItemValue(category, name);
    if (isDuplicateItem(val, index)) {
        warnDuplicate(nameInput);
        return;
    }

    cancelPick();
    moveItemMetadata(items[index], val);
    items.splice(index, 1);
    insertItemByTime(val);
    sortItems(false);
    suppressNextListAnimation = true;
    render();
    if (document.body.classList.contains('teaching-mode')) {
        setTeachingStep(teachingStep);
    }
    markListChanged();
}

function cancelInlineEdit() {
    if (!document.querySelector('li.item-row.editing')) return;
    suppressNextListAnimation = true;
    render();
}

// 进入列表内编辑
// shouldFocus=false 时不自动聚焦输入框，手机上就不会自动弹出输入法
function startEdit(index, shouldFocus = true) {
    ignoreNextEditOutsideClick = true;
    suppressNextListAnimation = true;
    render();
    const li = document.querySelector(`li.item-row[data-index="${index}"]`);
    if (!li) return;
    const parts = splitItemForEdit(items[index]);
    li.classList.add('editing');
    li.innerHTML = `
  <span class="drag-handle item-drag-handle">⠿</span>
  <div class="item-input-group item-edit-group">
    <input class="category-input" type="text" placeholder="类别可留空" maxlength="20" value="${escapeAttribute(parts.category)}">
    <span class="input-separator"></span>
    <input class="name-input" type="text" placeholder="名称，回车保存" maxlength="80" value="${escapeAttribute(parts.name)}">
  </div>
  <button class="save" data-index="${index}" title="保存">✓</button>
  <button class="cancel" title="取消">↩</button>
`;
    const categoryInput = li.querySelector('.category-input');
    const nameInput = li.querySelector('.name-input');
    setupCategoryNameNavigation(categoryInput, nameInput);
    categoryInput.addEventListener('blur', function () {
        validateCategoryInput(this);
    });
    categoryInput.addEventListener('keydown', function (e) {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter') {
            e.preventDefault();
            nameInput.focus();
        }
        if (e.key === 'Escape') cancelInlineEdit();
    });
    nameInput.addEventListener('input', function () {
        this.setCustomValidity('');
    });
    nameInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) saveEdit(index);
        if (e.key === 'Escape') cancelInlineEdit();
    });
    if (shouldFocus) nameInput.focus();
    const saveBtn = li.querySelector('.save');
    const cancelBtn = li.querySelector('.cancel');
    saveBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        saveEdit(index);
    });
    cancelBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        cancelInlineEdit();
    });
    updateCategoryValidity(categoryInput);
}

// 列表变化、切换分区或进入教学时取消尚未结束的抽取，避免异步回调串用新列表。
let pickTimer = null;
let pickGeneration = 0;
function cancelPick() {
    stopIdleReel();
    const wasDrawing = drawStage === 'drawing';
    pickGeneration++;
    clearTimeout(pickTimer);
    pickTimer = null;
    clearResultMotion();
    const button = document.getElementById('pickBtn');
    button.disabled = false;
    if (wasDrawing) {
        document.getElementById('result').replaceChildren();
        latestResultText = '';
        setDrawStage('idle');
    } else setDrawStage(drawStage);
    if (document.body.classList.contains('teaching-mode')) updateTeachingInputLock();
}

// 按设置时长滚动抽取。
function pick() {
    if (!isPickerSection()) return;
    const resultEl = document.getElementById('result');
    const pickBtn = document.getElementById('pickBtn');

    const drawableItems = getDrawableItems();
    if (items.length === 0 || drawableItems.length === 0) {
        hideResultConfirm();
        refreshIdleReel(true);
        return;
    }

    if (pickBtn.disabled) return; // 动画进行中，防连点

    if (resultHidden) {
        resultHidden = false;
        resultEl.classList.remove('hidden-result');
    }
    stopIdleReel();
    setDrawStage('drawing');

    const generation = ++pickGeneration;
    const totalRolls = Math.max(6, Math.round(drawDurationSeconds * 22));
    const drawDurationMs = drawDurationSeconds * 1000;
    let roll = 0;
    let lastIdx = -1;
    // 先确定滚动队列，再显示下一个候选；已露出的下行不会在下一轮换字。
    const sequence = [];
    const visibleNext = resultEl.querySelector('.idle-reel-track [data-slot="1"]')?.textContent;
    const first = drawableItems.find(entry => getItemDisplay(entry.item) === visibleNext);
    for (let index = 0; index <= totalRolls; index++) {
        let candidate = index === 0 && first ? first : weightedDrawablePick() || drawableItems[0];
        let retries = 0;
        while (index > 0 && drawableItems.length > 1 && candidate.index === sequence[index - 1].index && retries++ < 20) {
            candidate = weightedDrawablePick() || drawableItems[0];
        }
        sequence.push(candidate);
    }

    pickBtn.disabled = true;
    pickBtn.textContent = '抽取中…';

    // 清除上次高亮
    document.querySelectorAll('li.highlight').forEach(el => el.classList.remove('highlight'));

    function doRoll() {
        if (generation !== pickGeneration) return;
        const picked = sequence[roll];
        const nextText = getItemDisplay(sequence[roll + 1].item);
        lastIdx = picked.index;
        const progress = roll / Math.max(1, totalRolls - 1);
        roll++;
        if (roll >= totalRolls) {
            // 最终结果保持锐利，只有一次轻微过冲的停靠，不带速度残影。
            setResultText(getItemDisplay(items[lastIdx]), true, 160, { reel: true, settle: true, strength: 0, nextText });
            newItemsUntilNextDraw.clear();
            addDrawHistory(items[lastIdx]);
            var category = getItemCategory(items[lastIdx]);
            if (!isCategoryCollapsed(category)) {
                pickedItemIndex = lastIdx;
            } else {
                pickedCategory = category;
            }
            incrementPickCount(items[lastIdx]);
            pickBtn.disabled = false;
            pickBtn.textContent = '抽一个';
            showResultConfirm();
            if (document.body.classList.contains('teaching-mode') && teachingStep === 5) {
                teachingPickDone = true;
                updateTeachingNextState();
            }
            return;
        }

        // 早期快速连续掠过，后段减速并减弱纵向残影；动画不超过本轮间隔。
        const delayProgress = roll / totalRolls;
        const averageDelay = drawDurationMs / Math.max(1, totalRolls - 1);
        const delay = Math.max(14, averageDelay * (0.45 + delayProgress * 1.1));
        const strength = Math.pow(1 - progress, 1.4);
        setResultText(getItemDisplay(picked.item), true, delay, { reel: true, strength, nextText });
        pickTimer = setTimeout(doRoll, delay);
    }

    doRoll();
}

function clearTeachingHighlights() {
    document.querySelectorAll('.teaching-highlight').forEach(el => el.classList.remove('teaching-highlight'));
    // 第 9 步的闪烁类也要清掉，否则「下一步」「返回」会一直停在闪完的高亮态
    document.querySelectorAll('.teaching-return-flash, .teaching-next-flash')
        .forEach(el => el.classList.remove('teaching-return-flash', 'teaching-next-flash'));
}

function updateTeachingInputLock() {
    const categoryInput = document.getElementById('categoryInput');
    const nameInput = document.getElementById('itemInput');
    const addBtn = document.getElementById('addBtn');
    const pickBtn = document.getElementById('pickBtn');
    const inTeachingMode = document.body.classList.contains('teaching-mode');
    // 教学第 1、2 步设成只读，点输入框只弹建议选项，不唤起设备键盘
    const categoryReadOnly = inTeachingMode && teachingStep === 1;
    const nameReadOnly = inTeachingMode && teachingStep === 2;
    categoryInput.readOnly = categoryReadOnly;
    nameInput.readOnly = nameReadOnly;
    categoryInput.inputMode = categoryReadOnly ? 'none' : 'text';
    nameInput.inputMode = nameReadOnly ? 'none' : 'text';
    if (!inTeachingMode) {
        categoryInput.disabled = false;
        nameInput.disabled = false;
        if (addBtn) addBtn.disabled = isCategoryInputInvalid(categoryInput);
        if (pickBtn) pickBtn.disabled = false;
        const toggleResultBtn = document.getElementById('toggleResultBtn');
        if (toggleResultBtn && toggleResultBtn.style.display !== 'none') toggleResultBtn.disabled = false;
        return;
    }

    const editableCurrentStep = teachingStep === teachingLatestStep;
    categoryInput.disabled = !(editableCurrentStep && teachingStep === 1);
    nameInput.disabled = !(editableCurrentStep && (teachingStep === 2 || teachingStep === 3) && !isTeachingStepComplete());
    if (addBtn) addBtn.disabled = !(editableCurrentStep && teachingStep === 3 && !isTeachingStepComplete());
    if (pickBtn) pickBtn.disabled = !(editableCurrentStep && teachingStep === 5 && !isTeachingStepComplete());
    const toggleResultBtn = document.getElementById('toggleResultBtn');
    if (toggleResultBtn && toggleResultBtn.style.display !== 'none') {
        toggleResultBtn.disabled = teachingStep !== 6;
    }
}

function isTeachingStepComplete() {
    const categoryInput = document.getElementById('categoryInput');
    const nameInput = document.getElementById('itemInput');
    if (teachingStep === 0) return true;
    if (teachingStep === 1) return categoryInput?.value.trim() === '一食';
    if (teachingStep === 2) return nameInput?.value.trim() === '兰州拉面';
    if (teachingStep === 3) return items.includes('一食 兰州拉面');
    if (teachingStep === 4) return teachingStep4Released;
    if (teachingStep === 5) return teachingPickDone;
    if (teachingStep === 6) return teachingConfirmDone;
    if (teachingStep === 7) return teachingMockImportDone;
    if (teachingStep === 8) return true;
    if (teachingStep === 9) return true;
    if (teachingStep === 10) return true;
    if (teachingStep === 11) return true;
    if (teachingStep === 12) return true;
    if (teachingStep === 13) return true;
    if (teachingStep === 14) return true;
    if (teachingStep === 15) return true;
    if (teachingStep === 16) return true;
    return true;
}

function updateTeachingNextState() {
    if (!document.body.classList.contains('teaching-mode')) return;
    const nextBtn = document.getElementById('teachingNextBtn');
    const prevBtn = document.getElementById('teachingPrevBtn');
    if (nextBtn) {
        nextBtn.disabled = teachingStep === teachingLatestStep && !isTeachingStepComplete();
    }
    if (prevBtn) prevBtn.disabled = teachingStep <= 0;
    updateTeachingInputLock();
}

// 教学第 1、2 步的输入框是只读的，改成点一下在下方弹出建议选项，
// 这样手机上不会唤起输入法，照着点就能完成这两步。
const TEACHING_SUGGESTIONS = {
    1: { inputId: 'categoryInput', label: '输入“一食”', value: '一食' },
    2: { inputId: 'itemInput', label: '输入“兰州拉面”', value: '兰州拉面' }
};

function closeTeachingSuggestionMenu() {
    document.getElementById('teachingSuggestionMenu')?.remove();
}

function openTeachingSuggestionMenu(inputId) {
    // teachingStep 退出教学后不会归零，这里必须自己判断，否则主页点输入框也会弹建议
    if (!document.body.classList.contains('teaching-mode')) return;
    const suggestion = TEACHING_SUGGESTIONS[teachingStep];
    if (!suggestion || suggestion.inputId !== inputId) return;
    if (document.getElementById('teachingSuggestionMenu')) {
        closeTeachingSuggestionMenu();
        return;
    }
    const input = document.getElementById(inputId);
    if (!input) return;
    const menu = document.createElement('div');
    menu.className = 'category-dropdown-menu teaching-suggestion-menu';
    menu.id = 'teachingSuggestionMenu';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = suggestion.label;
    btn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeTeachingSuggestionMenu();
        input.value = suggestion.value;
        if (inputId === 'categoryInput') updateCategoryValidity(input);
        updateTeachingNextState();
    });
    menu.appendChild(btn);
    (input.closest('.item-input-group') || document.body).appendChild(menu);
    menu.style.left = `${input.offsetLeft}px`;
    menu.style.minWidth = `${Math.max(input.offsetWidth, 120)}px`;
}

function addTeachingDemoItems() {
    const demoItems = ['一食 沙县小吃', '二食 麻辣香锅', '瑞幸咖啡'];
    demoItems.forEach(item => {
        if (!items.some(existing => existing.trim().toLowerCase() === item.toLowerCase())) {
            insertItemByTime(item);
        }
    });
    sortItems(false);
    render();
}

function findItemRowByName(name) {
    const index = items.indexOf(name);
    return index >= 0 ? document.querySelector(`li.item-row[data-index="${index}"]`) : null;
}

function openTeachingEditExample() {
    const index = items.indexOf('一食 牛肉面') >= 0 ? items.indexOf('一食 牛肉面') : items.indexOf('一食 兰州拉面');
    if (index < 0) return;
    // 教学第 12 步只是展示"类别也能改"，不自动聚焦，避免手机上自动弹输入法
    startEdit(index, false);
    document.querySelector(`li.item-row[data-index="${index}"] .category-input`)?.classList.add('teaching-highlight');
}

function closeTeachingInlineEdit() {
    if (document.querySelector('li.item-row.editing')) {
        suppressNextListAnimation = true;
        render();
    }
}

function flashTeachingStepZeroCard() {
    const card = document.querySelector('.teaching-panel-card');
    if (!card) return;
    card.classList.remove('step-zero-flash');
    void card.offsetWidth;
    card.classList.add('step-zero-flash');
}

// 第 9 步要让「下一步」和「返回」一起闪。两边在同一个循环里去掉类、强制重排、
// 再加回类，动画时长与方向完全相同，所以看起来是同步的。
function flashTeachingStepNineActions() {
    const nextBtn = document.getElementById('teachingNextBtn');
    const backBtn = document.getElementById('backFromTeachingBtn');
    if (nextBtn) {
        nextBtn.classList.remove('teaching-next-flash');
        void nextBtn.offsetWidth;
        nextBtn.classList.add('teaching-next-flash');
    }
    if (backBtn) {
        backBtn.classList.remove('teaching-return-flash');
        void backBtn.offsetWidth;
        backBtn.classList.add('teaching-return-flash');
    }
}

function getTeachingMockImportData() {
    const mockItems = ['甜点 提拉米苏', '甜点 芋泥蛋糕', '夜宵 烤冷面', '饮品 蜂蜜柚子茶'];
    return {
        items: mockItems,
        categoryOrder: ['甜点', '夜宵', '饮品'],
        teachingMock: true
    };
}

function openTeachingMockImport() {
    document.getElementById('teachingMockImportOverlay')?.classList.add('show');
    document.getElementById('mockExampleFileBtn')?.classList.add('teaching-highlight');
}

function closeTeachingMockImport() {
    document.getElementById('teachingMockImportOverlay')?.classList.remove('show');
    document.getElementById('mockExampleFileBtn')?.classList.remove('teaching-highlight');
}

function applyTeachingMockImport() {
    if (!document.body.classList.contains('teaching-mode') || teachingStep !== 7) return;
    closeTeachingMockImport();
    pendingImportData = getTeachingMockImportData();
    const dialogText = document.getElementById('importDialogText');
    dialogText.innerHTML = `将导入 <strong>${pendingImportData.items.length} 项</strong>。<br><strong>合并导入</strong>：保留当前教学列表，只把文件里的新项目追加进来，适合接收别人分享的补充列表。<br><strong>覆盖导入</strong>：清空当前列表，完全换成文件里的内容，适合恢复备份。<br>这里请点击 <strong>合并导入</strong>，看看导入内容如何补充到现有列表。`;
    document.getElementById('importDialogOverlay').classList.add('show');
    const mergeBtn = document.getElementById('mergeImportBtn');
    if (mergeBtn) mergeBtn.disabled = false;
    mergeBtn?.classList.add('teaching-highlight');
    // 教学这一步只演示合并导入，另外两个入口封住
    const overwriteBtn = document.getElementById('overwriteImportBtn');
    if (overwriteBtn) overwriteBtn.disabled = true;
    const cancelBtn = document.getElementById('cancelImportBtn');
    if (cancelBtn) cancelBtn.disabled = true;
}

function completeTeachingMockImport() {
    teachingMockImportDone = true;
    // 模拟导入做完了，把「导入JSON」重新封住，避免它看着能点其实没反应
    document.body.classList.remove('teaching-import-step');
    undoImportState = null;
    hasUnsavedExport = false;
    hideImportUndoPrompt();
    updateExportStatus();
    document.getElementById('exportReminder')?.classList.remove('show');
    resetImportDialogActions();
    document.getElementById('teachingNextBtn')?.classList.add('teaching-highlight');
    updateTeachingNextState();
}

function renderTeachingFeatureText(features) {
    return features.map((feature, index) => {
        const content = `<strong>${feature.label}</strong>：${feature.text}`;
        return index === teachingFeatureIndex ? `<span class="teaching-text-highlight">${content}</span>` : content;
    }).join('<br>');
}

function highlightTeachingFeature(featureKeys) {
    const settingsWrap = document.querySelector('.settings-wrap');
    const settingsMenu = document.getElementById('settingsMenu');
    settingsWrap?.classList.remove('open');
    settingsMenu?.classList.remove('open');
    const key = featureKeys[teachingFeatureIndex];
    if (key === 'scope') {
        document.querySelectorAll('.category-draw-scope').forEach(scope => scope.classList.add('teaching-highlight'));
        document.getElementById('drawScopeAllBtn')?.classList.add('teaching-highlight');
        return;
    }
    if (key === 'export') {
        settingsWrap?.classList.add('open');
        settingsMenu?.classList.add('open');
        document.getElementById('settingsBtn')?.classList.add('teaching-highlight');
        // 「导出JSON」教学期间是禁用的（不下载文件），所以不把它点亮，
        // 只打开菜单让用户看到入口位置
        return;
    }
    if (key === 'rename') {
        document.querySelector('.rename-category-btn')?.classList.add('teaching-highlight');
        return;
    }
    const targets = {
        search: document.getElementById('listSearchInput'),
        expand: document.getElementById('expandAllBtn')
    };
    targets[key]?.classList.add('teaching-highlight');
}

function highlightTeachingCategory(category) {
    document.querySelector(`li.category[data-category="${CSS.escape(category)}"] .category-title`)?.classList.add('teaching-highlight');
}

function openSettingsMenuForTeaching(highlightId) {
    setTimeout(() => {
        const settingsWrap = document.querySelector('.settings-wrap');
        const settingsMenu = document.getElementById('settingsMenu');
        settingsWrap?.classList.add('open');
        settingsMenu?.classList.add('open');
        document.getElementById('settingsBtn')?.classList.add('teaching-highlight');
        document.getElementById(highlightId)?.classList.add('teaching-highlight');
    }, 0);
}

function setTeachingStep(step) {
    teachingStep = step;
    // 模拟导入做完后即使回到第 7 步也不再放开「导入JSON」
    document.body.classList.toggle('teaching-import-step', step === 7 && !teachingMockImportDone);
    clearTeachingHighlights();
    const kicker = document.getElementById('teachingKicker');
    const title = document.getElementById('teachingTitle');
    const desc = document.getElementById('teachingDesc');
    const nextBtn = document.getElementById('teachingNextBtn');
    const categoryInput = document.getElementById('categoryInput');
    const nameInput = document.getElementById('itemInput');
    const inputGroup = categoryInput?.closest('.item-input-group');
    if (!title || !desc || !nextBtn || !kicker) return;

    if (step === 0) {
        kicker.textContent = '0';
        title.textContent = '欢迎进入教学页面';
        desc.innerHTML = '三个页面共用上方输入区和纵向分类列表；这里演示“是啊吃什么”的分类抽取与列表管理，使用独立的教学列表，不影响你的真实记录。顶部另有“之后想吃”和“饭后加餐”两个分类清单，退出教学后可以使用。点击下一步开始操作。';
        nextBtn.textContent = '下一步';
        flashTeachingStepZeroCard();
        updateTeachingNextState();
        return;
    }

    if (step === 1) {
        kicker.textContent = '1';
        title.textContent = '添加有类别的条目';
        desc.innerHTML = '先点击<strong>类别框</strong>，在下方选择 <strong>输入“一食”</strong>。类别可留空，也可填写 1–20 个汉字、英文字母或数字，例如“第一食堂”；不含空格和符号。选好后，点击下一步。';
        nextBtn.textContent = '下一步';
        if (teachingStep === teachingLatestStep && !isTeachingStepComplete()) {
            categoryInput?.classList.add('teaching-highlight');
        }
        updateTeachingNextState();
        return;
    }

    if (step === 2) {
        kicker.textContent = '2';
        title.textContent = '填写条目名称';
        desc.innerHTML = '现在点击<strong>名称框</strong>，在下方选择 <strong>输入“兰州拉面”</strong>。名称是实际会参与抽取的内容，最多 80 字；允许汉字、英文字母、数字、半角空格及“输入格式说明”列出的全部符号。其余字符会被拦截，输入框附近会提示并避开键盘，不打断输入。';
        nextBtn.textContent = '下一步';
        if (teachingStep === teachingLatestStep && !isTeachingStepComplete()) {
            nameInput?.classList.add('teaching-highlight');
        }
        updateTeachingNextState();
        return;
    }

    if (step === 3) {
        kicker.textContent = '3';
        title.textContent = '添加到待抽列表';
        desc.innerHTML = '点击 <strong>添加</strong>。项目会进入下方记录列表，并按照 <strong>一食</strong> 自动分类。到此你已经学会了添加一个带类别的项目。';
        nextBtn.textContent = '下一步';
        if (isTeachingStepComplete()) {
            highlightTeachingCategory('一食');
        } else if (teachingStep === teachingLatestStep) {
            document.getElementById('addBtn')?.classList.add('teaching-highlight');
        }
        updateTeachingNextState();
        return;
    }

    if (step === 4) {
        kicker.textContent = '4';
        title.textContent = '看看自动分组';
        desc.innerHTML = '我会再添加 <strong>一食 沙县小吃</strong>、<strong>二食 麻辣香锅</strong> 和 <strong>瑞幸咖啡</strong>。不同类别会自动分类在不同的组内，允许<strong>不填写类别</strong>，此时项目将进入未分类组。';
        nextBtn.textContent = '下一步';
        if (teachingStep === teachingLatestStep && !teachingStep4Released) {
            addTeachingDemoItems();
            teachingStep4Released = false;
            clearTimeout(teachingStep4ReleaseTimer);
            teachingStep4ReleaseTimer = setTimeout(() => {
                teachingStep4Released = true;
                updateTeachingNextState();
            }, 2000);
        }
        updateTeachingNextState();
        return;
    }

    if (step === 5) {
        kicker.textContent = '5';
        title.textContent = '试着抽一个';
        desc.innerHTML = '现在点击 <strong>抽一个</strong>，系统会从待抽列表里随机选出一个项目。';
        nextBtn.textContent = '下一步';
        if (teachingStep === teachingLatestStep && !isTeachingStepComplete()) {
            document.getElementById('pickBtn')?.classList.add('teaching-highlight');
        }
        updateTeachingNextState();
        return;
    }

    if (step === 6) {
        kicker.textContent = '6';
        title.textContent = '确认结果';
        desc.innerHTML = '抽取结果会停在两侧小三角指向的位置，原按钮分成左侧“再来一次”和右侧“确定”。点击右侧 <strong>确定</strong>，按钮重新合并为“抽一个”，窗口恢复日常滚动展示。';
        nextBtn.textContent = '下一步';
        if (teachingStep === teachingLatestStep && !isTeachingStepComplete()) {
            document.getElementById('toggleResultBtn')?.classList.add('teaching-highlight');
        } else if (isTeachingStepComplete()) {
            nextBtn.classList.add('teaching-highlight');
        }
        updateTeachingNextState();
        return;
    }

    if (step === 7) {
        closeTeachingInlineEdit();
        kicker.textContent = '7';
        title.textContent = '模拟导入分享列表';
        desc.innerHTML = '导入适合接收别人分享的待抽列表，也方便在不同设备间迁移。这里用模拟窗口演示：请先点击待抽列表右上角的 <strong>☰</strong>，菜单打开后点击金光提示的 <strong>导入JSON</strong>，随后选择 <strong>example-list.json</strong>，再按说明选择导入方式。';
        nextBtn.textContent = '下一步';
        if (!teachingMockImportDone) {
            document.getElementById('settingsBtn')?.classList.add('teaching-highlight');
        }
        updateTeachingNextState();
        return;
    }

    if (step === 8) {
        closeTeachingInlineEdit();
        openSettingsMenuForTeaching('shareCodeGenBtn');
        kicker.textContent = '8';
        title.textContent = '认识分享码';
        desc.innerHTML = '除了导出 JSON 文件，也可以生成一段分享码，复制到其他设备就能导入同样的列表。分享码是一段纯文本，方便通过聊天软件发送以及备份。';
        nextBtn.textContent = '下一步';
        updateTeachingNextState();
        return;
    }

    if (step === 9) {
        kicker.textContent = '9';
        title.textContent = '基础操作完成';
        desc.innerHTML = '至此你已经学会了所有基础操作。你可以从左上角退出教学模式，也可以继续了解更多小功能。';
        nextBtn.textContent = '下一步';
        flashTeachingStepNineActions();
        updateTeachingNextState();
        return;
    }

    if (step === 10) {
        kicker.textContent = '10';
        title.textContent = '手动调整顺序';
        desc.innerHTML = '你可以拖动待抽列表里的分类或同类别条目，手动调整顺序。电脑端直接拖动；手机端请长按分类或条目的拖动手柄后再拖动。拖动时，蓝色横线会提示即将插入的位置。试试看也没关系，不操作也可以继续。';
        nextBtn.textContent = '下一步';
        document.querySelectorAll('#list .drag-handle').forEach(handle => handle.classList.add('teaching-highlight'));
        updateTeachingNextState();
        return;
    }

    if (step === 11) {
        kicker.textContent = '11';
        title.textContent = '修改一个条目';
        desc.innerHTML = '点击任意条目右侧的 \u22ef 按钮，再选择编辑，就可以修改名称或类别。你可以试着把 <strong>一食 兰州拉面</strong> 改成 <strong>一食 牛肉面</strong>，也可以直接下一步。';
        nextBtn.textContent = '下一步';
        if (teachingStep === teachingLatestStep) {
            findItemRowByName('一食 兰州拉面')?.querySelector('.item-more-btn')?.classList.add('teaching-highlight');
        }
        updateTeachingNextState();
        return;
    }

    if (step === 12) {
        kicker.textContent = '12';
        title.textContent = '类别也可以修改';
        desc.innerHTML = '编辑条目时，左侧类别框也可以修改。只要格式正确，保存后条目会按照新的类别自动进入对应分组。你可以试着改，也可以直接下一步。';
        nextBtn.textContent = '下一步';
        if (teachingStep === teachingLatestStep) {
            openTeachingEditExample();
        }
        updateTeachingNextState();
        return;
    }

    if (step === 13) {
        closeTeachingInlineEdit();
        kicker.textContent = '13';
        title.textContent = '删除一个条目';
        desc.innerHTML = '点击 <strong>瑞幸咖啡</strong> 右侧的 \u22ef 按钮，再选择删除，可以把它从待抽列表中移除。你可以试试看，也可以直接下一步。';
        nextBtn.textContent = '下一步';
        if (teachingStep === teachingLatestStep) {
            findItemRowByName('瑞幸咖啡')?.querySelector('.item-more-btn')?.classList.add('teaching-highlight');
        }
        updateTeachingNextState();
        return;
    }

    if (step === 14) {
        closeTeachingMockImport();
        const features = [
            { key: 'scope', label: '抽取范围', text: '每个分类右侧的勾选框表示是否参与抽取；取消勾选后，“是啊吃什么”不会抽到该分类。右上角的 <strong>全选</strong> 可以快速全选 / 全不选。' },
            { key: 'rename', label: '类别改名', text: '分类标题右侧的 <strong>改名</strong> 可以重命名整个分类。支持 1–20 个汉字、英文字母或数字，不含空格和符号，分类内项目会一起换到新类别。' },
            { key: 'export', label: '导出备份', text: '列表整理好后，可以从列表菜单导出JSON，之后需要迁移或备份时更安心。教学模式下这个入口是灰的，不会真的下载文件。' }
        ];
        kicker.textContent = '14';
        title.textContent = '列表管理功能';
        desc.innerHTML = renderTeachingFeatureText(features);
        nextBtn.textContent = teachingFeatureIndex >= features.length - 1 ? '下一步' : '继续';
        highlightTeachingFeature(features.map(feature => feature.key));
        updateTeachingNextState();
        return;
    }

    if (step === 15) {
        const features = [
            { key: 'search', label: '搜索', text: '可以用搜索框过滤待抽列表，快速找到想看的项目。' },
            { key: 'expand', label: '全展开 / 全收起', text: '可以一键展开或收起所有分类，整理列表视图。' }
        ];
        kicker.textContent = '15';
        title.textContent = '视图辅助功能';
        desc.innerHTML = renderTeachingFeatureText(features);
        nextBtn.textContent = teachingFeatureIndex >= features.length - 1 ? '下一步' : '继续';
        highlightTeachingFeature(features.map(feature => feature.key));
        updateTeachingNextState();
        return;
    }

    closeTeachingInlineEdit();
    closeTeachingMockImport();
    kicker.textContent = '16';
    title.textContent = '教学完成';
    desc.innerHTML = '教学到这里就结束了。退出后，顶部“之后想吃”可以记录想去的店，“饭后加餐”可以记录路边摊、小吃；三个清单共用类别与名称输入框和分类列表，切换时输入内容保留。另两个清单支持分类、编辑、删除及排序，但不参与抽取。中间“是啊吃什么”保留分类抽取功能。';
    nextBtn.textContent = '完成';
    updateTeachingNextState();
}

function ensureListOpen() {
    document.getElementById('listHeader')?.classList.remove('collapsed');
    document.getElementById('listBody')?.classList.remove('collapsed');
}

const PAGE_SWITCH_OUT_MS = 180;
const PAGE_SWITCH_IN_MS = 280;
let pageSwitching = false;

function clearPageSwitchClasses() {
    document.body.classList.remove(
        'page-switching',
        'page-to-teaching-out',
        'page-teaching-in',
        'page-to-home-out',
        'page-home-in'
    );
}

function waitForPageAnimation(name, duration, onComplete) {
    const panel = document.getElementById('pickerPanel');
    let finished = false;
    const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(fallback);
        panel.removeEventListener('animationend', handleEnd);
        onComplete();
    };
    const handleEnd = event => {
        // 子元素的高亮等动画会冒泡，不能提前结束整个页面的入场模糊。
        if (event.target === panel && event.animationName === name) finish();
    };
    panel.addEventListener('animationend', handleEnd);
    // 后台标签页或不支持动画时兜底；正常情况下由实际动画终点完成，
    // 不按从 JS 开始计时的固定时长移除样式，避免手机首帧延后时截断模糊。
    const fallback = setTimeout(finish, duration + 1000);
}

function runPageSwitch(outClass, inClass, applyChange) {
    if (pageSwitching) return;
    pageSwitching = true;
    clearPageSwitchClasses();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        try { applyChange(); } finally { pageSwitching = false; }
        return;
    }
    const toHome = outClass === 'page-to-home-out';
    waitForPageAnimation(toHome ? 'page-slide-out-right' : 'page-slide-out-left', PAGE_SWITCH_OUT_MS, () => {
        // 保持退场末帧至数据和布局切换完毕，同一帧直接交给入场动画，
        // 不在中间强制绘制没有动画/filter 的清晰页面。
        applyChange();
        waitForPageAnimation(toHome ? 'page-slide-in-left' : 'page-slide-in-right', PAGE_SWITCH_IN_MS, () => {
            clearPageSwitchClasses();
            pageSwitching = false;
        });
        document.body.classList.remove(outClass);
        document.body.classList.add(inClass);
    });
    document.body.classList.add('page-switching', outClass);
}

function transitionToTeachingMode() {
    runPageSwitch('page-to-teaching-out', 'page-teaching-in', enterTeachingMode);
}

function transitionToHomeMode() {
    runPageSwitch('page-to-home-out', 'page-home-in', exitTeachingMode);
}

function enterTeachingMode() {
    switchSection('picker', { animate: false });
    cancelPick();
    closeItemPopover();
    savedMainState = {
        items: [...items],
        categoryOrder: [...categoryOrder],
        collapsedCategories: [...collapsedCategories],
        uncheckedCategories: [...uncheckedCategories],
        listSearchQuery,
        hasUnsavedExport,
        newItemsUntilNextDraw: [...newItemsUntilNextDraw],
        categoryInputValue: document.getElementById('categoryInput').value,
        itemInputValue: document.getElementById('itemInput').value,
        drawWeights: { ...drawWeights },
        undoImportState
    };
    undoImportState = null;
    hideImportUndoPrompt();
    toggleResult();
    teachingItems = [];
    teachingCategoryOrder = [];
    teachingStep = 0;
    teachingLatestStep = 0;
    teachingStep4Released = false;
    teachingPickDone = false;
    teachingConfirmDone = false;
    teachingMockImportDone = false;
    teachingFeatureIndex = 0;
    items = teachingItems;
    categoryOrder = teachingCategoryOrder;
    collapsedCategories = [];
    uncheckedCategories = [];
    newItemsUntilNextDraw = new Set();
    setListSearchQuery('');
    hasUnsavedExport = false;
    updateDrawDurationDisplay();
    switchSection('picker');
    document.body.classList.add('teaching-mode');
    document.getElementById('listSearchInput').value = '';
    // 清空输入框，教学第 1、2 步从空白开始（进入前的值存在 savedMainState 里）
    const teachingCategoryInput = document.getElementById('categoryInput');
    teachingCategoryInput.value = '';
    document.getElementById('itemInput').value = '';
    updateCategoryValidity(teachingCategoryInput);
    closeTeachingSuggestionMenu();
    updateExportStatus();
    ensureListOpen();
    setTeachingStep(0);
    render();
}

function openTeachingExitDialog() {
    document.getElementById('teachingExitOverlay')?.classList.add('show');
}

function handleTeachingBack() {
    if (teachingStep === 0) {
        transitionToHomeMode();
        return;
    }
    openTeachingExitDialog();
}

function closeTeachingExitDialog() {
    document.getElementById('teachingExitOverlay')?.classList.remove('show');
}

// 通用确认弹窗，样式与「退出教学？」一致，用来替代浏览器原生 confirm()。
// 分两层：第一层说明后果，点「继续」后叠出第二层再问一次，
// 第二层点了才真正执行——这两处都会清空/覆盖数据且不可撤销，值得多一次确认。
let appConfirmAction = null;

function openAppConfirm(options) {
    document.getElementById('appConfirmTitle').textContent = options.title;
    document.getElementById('appConfirmDesc').textContent = options.desc || '';
    const okBtn = document.getElementById('appConfirmOkBtn');
    okBtn.textContent = options.confirmText || '确定';
    okBtn.classList.toggle('danger', options.danger !== false);

    // 第二层的文案由每个调用点自己给，措辞比第一层更具体
    document.getElementById('appConfirmFinalTitle').textContent = options.finalTitle || options.title;
    document.getElementById('appConfirmFinalDesc').textContent = options.finalDesc || '';
    const finalOkBtn = document.getElementById('appConfirmFinalOkBtn');
    finalOkBtn.textContent = options.finalConfirmText || options.confirmText || '确定';
    finalOkBtn.classList.toggle('danger', options.danger !== false);

    appConfirmAction = options.onConfirm || null;
    document.getElementById('appConfirmFinalOverlay').classList.remove('show');
    document.getElementById('appConfirmOverlay').classList.add('show');
}

function closeAppConfirm() {
    appConfirmAction = null;
    document.getElementById('appConfirmFinalOverlay').classList.remove('show');
    document.getElementById('appConfirmOverlay').classList.remove('show');
}

// 第一层点「继续」：不关窗口，只是在上面再叠一层确认框
// （第一层留着不关，第二层的半透明遮罩会把第一层压暗，分层看得更清楚）
function confirmAppConfirm() {
    document.getElementById('appConfirmFinalOverlay').classList.add('show');
}

// 第二层点确认：到这里才真的执行
function confirmAppConfirmFinal() {
    const action = appConfirmAction;
    closeAppConfirm();
    if (action) action();
}

function exitTeachingMode() {
    cancelPick();
    closeItemPopover();
    closeTeachingMockImport();
    pendingImportData = null;
    document.getElementById('importDialogOverlay').classList.remove('show');
    document.body.classList.remove('teaching-import-step');
    resetImportDialogActions();
    clearTeachingHighlights();
    closeTeachingSuggestionMenu();
    closeShareCodeView();
    document.body.classList.remove('teaching-mode');
    // 教学第 1、2 步可能填过内容，退出时还原进入前的值，避免串到主页面上
    const restoredCategoryInput = savedMainState ? (savedMainState.categoryInputValue || '') : '';
    const restoredItemInput = savedMainState ? (savedMainState.itemInputValue || '') : '';
    if (savedMainState) {
        items = savedMainState.items;
        categoryOrder = savedMainState.categoryOrder;
        collapsedCategories = savedMainState.collapsedCategories;
        uncheckedCategories = savedMainState.uncheckedCategories || [];
        setListSearchQuery(savedMainState.listSearchQuery);
        hasUnsavedExport = savedMainState.hasUnsavedExport;
        newItemsUntilNextDraw = new Set(savedMainState.newItemsUntilNextDraw || []);
        drawWeights = savedMainState.drawWeights;
        undoImportState = savedMainState.undoImportState;
        savedMainState = null;
    }
    const categoryInput = document.getElementById('categoryInput');
    categoryInput.value = restoredCategoryInput;
    document.getElementById('itemInput').value = restoredItemInput;
    updateCategoryValidity(categoryInput);
    document.getElementById('listSearchInput').value = listSearchQuery;
    updateExportStatus();
    toggleResult();
    if (undoImportState) showImportUndoPrompt();
    updateTeachingInputLock();
    render();
}

function moveCaretToEnd(input) {
    const end = input.value.length;
    input.focus();
    input.setSelectionRange(end, end);
}

function setupCategoryNameNavigation(categoryInput, nameInput) {
    FoodInput.bind(categoryInput, 'category');
    FoodInput.bind(nameInput, 'name');

    categoryInput.addEventListener('compositionend', function () {
        updateCategoryValidity(this);
        updateTeachingNextState();
    });

    categoryInput.addEventListener('input', function () {
        updateCategoryValidity(this);
        updateTeachingNextState();
        var dd = document.getElementById('categoryDropdownMenu');
        if (dd) dd.remove();
    });

    nameInput.addEventListener('keydown', function (e) {
        if (e.key !== 'Backspace') return;
        if (this.value !== '' || this.selectionStart !== 0 || this.selectionEnd !== 0) return;
        e.preventDefault();
        moveCaretToEnd(categoryInput);
    });
}

function setupSplitInput(categoryId, nameId, submitFn) {
    const categoryInput = document.getElementById(categoryId);
    const nameInput = document.getElementById(nameId);

    setupCategoryNameNavigation(categoryInput, nameInput);

    categoryInput.addEventListener('blur', function () {
        validateCategoryInput(this);
        updateTeachingNextState();
    });

    categoryInput.addEventListener('keydown', function (e) {
        if (e.isComposing || e.keyCode === 229) return;
        if (e.key === 'Enter') {
            e.preventDefault();
            nameInput.focus();
        }
    });

    nameInput.addEventListener('input', function () {
        this.setCustomValidity('');
        updateTeachingNextState();
    });

    nameInput.addEventListener('keydown', function (e) {
        if (e.isComposing || e.keyCode === 229 || e.key !== 'Enter') return;
        if (document.body.classList.contains('teaching-mode') && teachingStep !== 3) return;
        e.preventDefault();
        e.stopPropagation();
        submitFn();
    });
}

function dismissGuideAttention() {
    if (guideAttentionDismissed) return;
    guideAttentionDismissed = true;
    clearTimeout(guideTipFadeTimer);
    document.body.classList.remove('guide-attention', 'guide-tip-fading');
}

function disableGuideAttention() {
    setGuidePromptDisabled();
    dismissGuideAttention();
}

function enableGuideAttention() {
    if (isGuidePromptDisabled()) return;
    document.body.classList.remove('guide-tip-fading');
    document.body.classList.add('guide-attention');
    clearTimeout(guideTipFadeTimer);
    guideTipFadeTimer = setTimeout(() => {
        if (!guideAttentionDismissed) document.body.classList.add('guide-tip-fading');
    }, 3000);
    document.addEventListener('pointerdown', dismissGuideAttention, { once: true });
}

// ===== 事件绑定 =====
document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopIdleReel();
    else refreshIdleReel(true);
});
window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => {
    if (drawStage === 'idle') refreshIdleReel(true);
});
const renameCategoryOverlay = document.getElementById('renameCategoryOverlay');
FoodInput.bind(document.getElementById('renameCategoryInput'), 'category');
document.getElementById('renameCategoryForm').addEventListener('submit', event => {
    event.preventDefault();
    renameCategory(renamingCategory, document.getElementById('renameCategoryInput').value);
});
document.getElementById('cancelRenameCategoryBtn').addEventListener('click', () => renameCategoryOverlay.classList.remove('show'));
renameCategoryOverlay.addEventListener('click', event => {
    if (event.target === renameCategoryOverlay) renameCategoryOverlay.classList.remove('show');
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') renameCategoryOverlay.classList.remove('show');
});
document.getElementById('addBtn').addEventListener('click', addItem);
document.getElementById('categoryInput').addEventListener('click', function () {
    openTeachingSuggestionMenu('categoryInput');
});
document.getElementById('itemInput').addEventListener('click', function () {
    openTeachingSuggestionMenu('itemInput');
});
document.getElementById('categoryDropdownBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    if (document.body.classList.contains('teaching-mode')) {
        openTeachingSuggestionMenu('categoryInput');
        return;
    }
    var existing = document.getElementById('categoryDropdownMenu');
    if (existing) { existing.remove(); return; }
    var groups = buildGroups();
    if (groups.length === 0) return;
    var menu = document.createElement('div');
    menu.className = 'category-dropdown-menu';
    menu.id = 'categoryDropdownMenu';
    for (var i = 0; i < groups.length; i++) {
        var cat = groups[i].category;
        var btn = document.createElement('button');
        btn.textContent = cat;
        btn.addEventListener('click', function (c) {
            return function () {
                document.getElementById('categoryInput').value = c === UNCATEGORIZED ? '' : c;
                updateCategoryValidity(document.getElementById('categoryInput'));
                document.getElementById('categoryInput').focus();
                document.getElementById('itemInput').focus();
                menu.remove();
            };
        }(cat));
        menu.appendChild(btn);
    }
    this.parentElement.appendChild(menu);
});
setupSplitInput('categoryInput', 'itemInput', addItem);
document.getElementById('newUserGuideBtn').addEventListener('click', transitionToTeachingMode);
document.getElementById('neverShowGuideBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    disableGuideAttention();
});
document.getElementById('backFromTeachingBtn').addEventListener('click', handleTeachingBack);
document.getElementById('cancelTeachingExitBtn').addEventListener('click', closeTeachingExitDialog);
document.getElementById('confirmTeachingExitBtn').addEventListener('click', function () {
    closeTeachingExitDialog();
    transitionToHomeMode();
});
document.getElementById('teachingExitOverlay').addEventListener('click', function (e) {
    if (e.target === this) closeTeachingExitDialog();
});
document.getElementById('teachingNextBtn').addEventListener('click', function () {
    if (teachingStep === teachingLatestStep && !isTeachingStepComplete()) return;
    if (teachingStep === 14 && teachingFeatureIndex < 2) {
        teachingFeatureIndex++;
        setTeachingStep(14);
        return;
    }
    if (teachingStep === 15 && teachingFeatureIndex < 1) {
        teachingFeatureIndex++;
        setTeachingStep(15);
        return;
    }
    if (teachingStep === 16) {
        transitionToHomeMode();
        return;
    }
    if (teachingStep === 14 || teachingStep === 15) teachingFeatureIndex = 0;
    teachingLatestStep = Math.max(teachingLatestStep, teachingStep + 1);
    setTeachingStep(teachingStep + 1);
});
document.getElementById('teachingPrevBtn').addEventListener('click', function () {
    if (teachingStep === 14 && teachingFeatureIndex > 0) {
        teachingFeatureIndex--;
        setTeachingStep(14);
        return;
    }
    if (teachingStep === 15 && teachingFeatureIndex > 0) {
        teachingFeatureIndex--;
        setTeachingStep(15);
        return;
    }
    teachingFeatureIndex = 0;
    setTeachingStep(Math.max(0, teachingStep - 1));
});
document.getElementById('pickBtn').addEventListener('click', pick);
document.getElementById('toggleResultBtn').addEventListener('click', toggleResult);
document.getElementById('statsBtn').addEventListener('click', function (e) {
    if (document.body.classList.contains('teaching-mode')) return;
    e.stopPropagation();
    document.getElementById('settingsMenu').classList.remove('open');
    this.closest('.settings-wrap').classList.remove('open');
    renderStats();
    document.getElementById('statsOverlay').classList.add('show');
});
document.getElementById('statsCloseBtn').addEventListener('click', function () {
    document.getElementById('statsOverlay').classList.remove('show');
});
document.getElementById('statsTogglePick').addEventListener('change', function () {
    statsShowPick = this.checked;
    // 取消勾选时，如果当前正按这一列排序，切到另一列，避免顺序看不出依据
    if (!statsShowPick && statsSortKey === 'pick') { statsSortKey = 'eaten'; }
    renderStats();
});
document.getElementById('statsToggleEaten').addEventListener('change', function () {
    statsShowEaten = this.checked;
    if (!statsShowEaten && statsSortKey === 'eaten') { statsSortKey = 'pick'; }
    renderStats();
});
document.getElementById('statsOverlay').addEventListener('click', function (e) {
    if (e.target === this) this.classList.remove('show');
});

// 今天我吃了……
// 就餐弹窗选中的值（原生 select 已换成和类别输入框一致的自定义列表）
var eatenCategory = '';
var eatenItem = '';

function closeEatenMenus() {
    document.getElementById('eatenCategoryMenu').classList.remove('open');
    document.getElementById('eatenItemMenu').classList.remove('open');
}

function fillEatenMenu(menu, options, onPick) {
    menu.innerHTML = '';
    if (options.length === 0) {
        var empty = document.createElement('span');
        empty.className = 'eaten-select-empty';
        empty.textContent = '暂无可选项';
        menu.appendChild(empty);
        return;
    }
    options.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = opt.label;
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            onPick(opt.value);
            closeEatenMenus();
        });
        menu.appendChild(btn);
    });
}

function setEatenItem(item) {
    eatenItem = item;
    var label = document.getElementById('eatenItemSelectLabel');
    label.textContent = item ? getItemNameInCategory(item, eatenCategory) : '选择项目';
    label.classList.toggle('placeholder', !item);
    document.getElementById('eatenConfirmBtn').disabled = !item;
}

function setEatenCategory(category) {
    eatenCategory = category;
    var label = document.getElementById('eatenCategorySelectLabel');
    label.textContent = category || '选择类别';
    label.classList.toggle('placeholder', !category);

    var itemBtn = document.getElementById('eatenItemSelectBtn');
    var itemMenu = document.getElementById('eatenItemMenu');
    itemMenu.innerHTML = '';
    setEatenItem('');
    if (!category) {
        itemBtn.disabled = true;
        return;
    }
    itemBtn.disabled = false;
    var catItems = items.filter(function (item) { return getItemCategory(item) === category; });
    fillEatenMenu(itemMenu, catItems.map(function (item) {
        return { value: item, label: getItemNameInCategory(item, category) };
    }), setEatenItem);
}

document.getElementById('iAteBtn').addEventListener('click', function () {
    if (document.body.classList.contains('teaching-mode')) return;
    closeEatenMenus();
    setEatenCategory('');
    fillEatenMenu(document.getElementById('eatenCategoryMenu'), buildGroups().map(function (group) {
        return { value: group.category, label: group.category };
    }), setEatenCategory);
    document.getElementById('eatenDialogOverlay').classList.add('show');
});

document.getElementById('eatenCategorySelectBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    var menu = document.getElementById('eatenCategoryMenu');
    var shouldOpen = !menu.classList.contains('open');
    closeEatenMenus();
    if (shouldOpen) menu.classList.add('open');
});

document.getElementById('eatenItemSelectBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    var menu = document.getElementById('eatenItemMenu');
    var shouldOpen = !menu.classList.contains('open');
    closeEatenMenus();
    if (shouldOpen) menu.classList.add('open');
});

document.getElementById('eatenConfirmBtn').addEventListener('click', function () {
    if (!eatenItem) return;
    incrementEatenCount(eatenItem);
    closeEatenMenus();
    document.getElementById('eatenDialogOverlay').classList.remove('show');
    showToast('已记录');
});

document.getElementById('eatenCancelBtn').addEventListener('click', function () {
    closeEatenMenus();
    document.getElementById('eatenDialogOverlay').classList.remove('show');
});

document.getElementById('eatenDialogOverlay').addEventListener('click', function (e) {
    if (e.target === this) {
        closeEatenMenus();
        this.classList.remove('show');
    }
});

// 下拉展开时会盖住弹窗底部的确认/取消，按下空白处先收起，避免误选到菜单项
document.addEventListener('pointerdown', function (e) {
    if (!e.target.closest('.eaten-select-field')) closeEatenMenus();
});

document.getElementById('toggleDrawHistoryBtn').addEventListener('click', toggleDrawHistory);
document.getElementById('clearDrawHistoryBtn').addEventListener('click', clearDrawHistory);
document.getElementById('drawDurationMinusBtn').addEventListener('click', function (e) {
    if (document.body.classList.contains('teaching-mode')) return;
    e.stopPropagation();
    setDrawDurationSeconds(drawDurationSeconds - 0.1);
});
document.getElementById('drawDurationPlusBtn').addEventListener('click', function (e) {
    if (document.body.classList.contains('teaching-mode')) return;
    e.stopPropagation();
    setDrawDurationSeconds(drawDurationSeconds + 0.1);
});
updateDrawDurationDisplay();
document.getElementById('formatHelpBtn').addEventListener('click', function () {
    document.getElementById('formatHelpOverlay').classList.add('show');
});
document.getElementById('formatHelpClose').addEventListener('click', function () {
    document.getElementById('formatHelpOverlay').classList.remove('show');
});
document.getElementById('formatHelpOverlay').addEventListener('click', function (e) {
    if (e.target === this) this.classList.remove('show');
});
document.getElementById('mockExampleFileBtn').addEventListener('click', applyTeachingMockImport);
document.getElementById('cancelMockImportBtn').addEventListener('click', closeTeachingMockImport);
document.getElementById('teachingMockImportOverlay').addEventListener('click', function (e) {
    if (e.target === this && teachingMockImportDone) closeTeachingMockImport();
});
document.getElementById('exportBtn').addEventListener('click', function () {
    // 和「导入JSON」一样，教学期间不产生真实副作用：不下载任何文件
    if (document.body.classList.contains('teaching-mode')) return;
    exportListFile();
});
document.getElementById('importBtn').addEventListener('click', function () {
    if (document.body.classList.contains('teaching-mode')) {
        if (teachingStep === 7 && !teachingMockImportDone) {
            document.getElementById('settingsMenu').classList.remove('open');
            this.closest('.settings-wrap')?.classList.remove('open');
            openTeachingMockImport();
        }
        return;
    }
    openImportFile();
});
document.getElementById('shareCodeGenBtn').addEventListener('click', function (e) {
    if (document.body.classList.contains('teaching-mode')) {
        // 教学全程都可用，弹的是教学版分享码窗口，不会真的生成分享码
        e.stopPropagation();
        document.getElementById('settingsMenu').classList.remove('open');
        this.closest('.settings-wrap').classList.remove('open');
        openTeachingShareCodeView();
        return;
    }
    e.stopPropagation();
    document.getElementById('settingsMenu').classList.remove('open');
    this.closest('.settings-wrap').classList.remove('open');
    openShareCodeView();
});
document.getElementById('shareCodeImpBtn').addEventListener('click', function (e) {
    if (document.body.classList.contains('teaching-mode')) return;
    e.stopPropagation();
    document.getElementById('settingsMenu').classList.remove('open');
    this.closest('.settings-wrap').classList.remove('open');
    openShareCodeImport();
});
document.getElementById('settingsBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    const menu = document.getElementById('settingsMenu');
    const isOpen = menu.classList.toggle('open');
    this.closest('.settings-wrap').classList.toggle('open', isOpen);
    if (document.body.classList.contains('teaching-import-step') && !teachingMockImportDone) {
        document.getElementById('importBtn')?.classList.toggle('teaching-highlight', isOpen);
    }
});
document.getElementById('resetStatsBtn').addEventListener('click', function () {
    // 按钮在统计页里，统计页只能从 ☰ 菜单进，教学模式下进不来，这里再兜一层
    if (document.body.classList.contains('teaching-mode')) return;
    // 归零后统计页不关，直接刷成 0，让人看见确实清了
    openAppConfirm({
        title: '还原统计？',
        desc: '所有项目的抽取次数和吃过次数都会归零。此操作不可撤销。',
        confirmText: '继续还原',
        finalTitle: '确定要还原统计吗？',
        finalDesc: '点击「确认还原」后，所有抽取次数和吃过次数立即归零。',
        finalConfirmText: '确认还原',
        onConfirm: resetPickCounts
    });
});

document.getElementById('appConfirmOkBtn').addEventListener('click', confirmAppConfirm);
document.getElementById('appConfirmCancelBtn').addEventListener('click', closeAppConfirm);
document.getElementById('appConfirmOverlay').addEventListener('click', function (e) {
    if (e.target === this) closeAppConfirm();
});
document.getElementById('appConfirmFinalOkBtn').addEventListener('click', confirmAppConfirmFinal);
// 第二层取消（按钮、点遮罩、Esc）等于整个放弃，两层一起关掉，
// 不留第一层让人再点一次取消
document.getElementById('appConfirmFinalBackBtn').addEventListener('click', closeAppConfirm);
document.getElementById('appConfirmFinalOverlay').addEventListener('click', function (e) {
    if (e.target === this) closeAppConfirm();
});
document.getElementById('importFileInput').addEventListener('change', function () {
    handleImportFile(this.files[0]);
});
document.getElementById('undoImportBtn').addEventListener('click', undoImport);
document.getElementById('mergeImportBtn').addEventListener('click', () => applyImport('merge'));
document.getElementById('overwriteImportBtn').addEventListener('click', function () {
    openAppConfirm({
        title: '覆盖导入？',
        desc: '将清空当前列表，完全替换为导入内容。此操作不可撤销。',
        confirmText: '继续覆盖',
        finalTitle: '确定要覆盖当前列表吗？',
        finalDesc: '当前列表会被导入内容完全替换，替换后无法恢复。',
        finalConfirmText: '确认覆盖',
        onConfirm: function () { applyImport('overwrite'); }
    });
});
document.getElementById('cancelImportBtn').addEventListener('click', cancelImport);
document.getElementById('importDialogOverlay').addEventListener('click', function (e) {
    if (e.target === this) cancelImport();
});
document.getElementById('shareCodeViewConfirmBtn').addEventListener('click', closeShareCodeView);
document.getElementById('shareCodeViewCopyBtn').addEventListener('click', copyShareCode);
document.getElementById('shareCodeImportConfirmBtn').addEventListener('click', handleShareCodeImport);
document.getElementById('shareCodeImportCancelBtn').addEventListener('click', closeShareCodeImport);
document.getElementById('listSearchInput').addEventListener('input', function () {
    setListSearchQuery(this.value);
    render();
});
document.addEventListener('keydown', function (e) {
    // 确认弹窗在任何模式下都能用 Esc 关掉
    // 确认弹窗在任何模式下都能用 Esc 关掉；第二层开着时一次关掉两层
    if (e.key === 'Escape' && document.getElementById('appConfirmOverlay').classList.contains('show')) {
        closeAppConfirm();
        return;
    }
    if (!document.body.classList.contains('teaching-mode')) return;
    if (e.key !== 'Enter') return;
    const nextBtn = document.getElementById('teachingNextBtn');
    if (!nextBtn || nextBtn.disabled) return;
    e.preventDefault();
    nextBtn.click();
});

document.addEventListener('click', function (e) {
    const settingsWrap = document.querySelector('.settings-wrap');
    const settingsMenu = document.getElementById('settingsMenu');
    if (settingsWrap && settingsMenu && settingsMenu.classList.contains('open') && !e.target.closest('.settings-wrap')) {
        settingsWrap.classList.remove('open');
        settingsMenu.classList.remove('open');
    }

    var itemPopover = document.getElementById('itemPopover');
    if (itemPopover && !e.target.closest('#itemPopover') && !e.target.closest('.item-more-btn')) {
        closeItemPopover();
    }

    var catDropdown = document.getElementById('categoryDropdownMenu');
    if (catDropdown && !e.target.closest('#categoryDropdownMenu') && !e.target.closest('#categoryDropdownBtn')) {
        catDropdown.remove();
    }

    var suggestionMenu = document.getElementById('teachingSuggestionMenu');
    if (suggestionMenu && !e.target.closest('#teachingSuggestionMenu') &&
        !e.target.closest('#categoryInput') && !e.target.closest('#itemInput') &&
        !e.target.closest('#categoryDropdownBtn')) {
        suggestionMenu.remove();
    }

    closeEatenMenus();

    const editingRow = document.querySelector('li.item-row.editing');
    if (editingRow && !e.target.closest('li.item-row.editing')) {
        if (ignoreNextEditOutsideClick) {
            ignoreNextEditOutsideClick = false;
        } else {
            cancelInlineEdit();
        }
    }

});

document.getElementById('expandAllBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    toggleAllCategories();
});

document.getElementById('drawScopeAllBtn').addEventListener('click', function (e) {
    e.stopPropagation();
    toggleAllDrawCategories();
});

// 拖拽排序（事件委托在 <ul> 上）
(function setupDrag() {
    const list = document.getElementById('list');
    let dragCategory = '';
    let dragItemIndex = -1;
    let dragItemCategory = '';
    let touchDragState = null;
    let pressFeedbackState = null;
    const touchDragDelay = 420;

    function clearPressFeedback() {
        if (!pressFeedbackState) return;
        clearTimeout(pressFeedbackState.timer);
        pressFeedbackState.element.classList.remove('touch-dragging');
        pressFeedbackState = null;
    }

    function resetDragState() {
        if (touchDragState) {
            clearTimeout(touchDragState.timer);
            const target = touchDragState.target.element;
            if (target.hasPointerCapture?.(touchDragState.pointerId)) target.releasePointerCapture(touchDragState.pointerId);
            touchDragState = null;
        }
        clearPressFeedback();
        list.querySelectorAll('li.drag-insert-before, li.drag-insert-after, li.touch-dragging').forEach(el => {
            el.classList.remove('drag-insert-before', 'drag-insert-after', 'touch-dragging');
        });
        dragCategory = '';
        dragItemIndex = -1;
        dragItemCategory = '';
    }

    window.cancelListDrag = resetDragState;

    function getDragTargetFromHandle(handle) {
        const categoryLi = handle.closest('li.category');
        const itemLi = handle.closest('li.item-row');
        if (categoryLi) {
            return {
                type: 'category',
                element: categoryLi,
                category: categoryLi.dataset.category
            };
        }
        if (itemLi) {
            return {
                type: 'item',
                element: itemLi,
                index: parseInt(itemLi.dataset.index),
                category: itemLi.dataset.category
            };
        }
        return null;
    }

    function getDragTargetFromPress(target) {
        const handle = target.closest('.drag-handle');
        if (!handle) return null;
        return getDragTargetFromHandle(handle);
    }

    function markDragOver(clientY, target) {
        list.querySelectorAll('li.drag-insert-before, li.drag-insert-after').forEach(el => el.classList.remove('drag-insert-before', 'drag-insert-after'));

        if (dragCategory) {
            const li = target?.closest?.('li.category');
            if (!li || li.dataset.category === dragCategory) return;
            const rect = li.getBoundingClientRect();
            li.classList.add(clientY > rect.top + rect.height / 2 ? 'drag-insert-after' : 'drag-insert-before');
            return;
        }

        if (dragItemIndex >= 0) {
            const li = target?.closest?.('li.item-row');
            if (!li || li.dataset.category !== dragItemCategory || parseInt(li.dataset.index) === dragItemIndex) return;
            const rect = li.getBoundingClientRect();
            li.classList.add(clientY > rect.top + rect.height / 2 ? 'drag-insert-after' : 'drag-insert-before');
        }
    }

    function applyDragDrop(target) {
        if (dragCategory) {
            const li = target?.closest?.('li.category');
            if (!li) return false;
            const insertAfter = li.classList.contains('drag-insert-after');
            const targetCategory = li.dataset.category;
            if (targetCategory === dragCategory) return false;

            const groups = buildGroups();
            const order = groups.map(group => group.category);
            const fromIndex = order.indexOf(dragCategory);
            const targetIndex = order.indexOf(targetCategory);
            if (fromIndex < 0 || targetIndex < 0) return false;

            const [moved] = order.splice(fromIndex, 1);
            let insertIndex = targetIndex;
            if (fromIndex < targetIndex) insertIndex--;
            if (insertAfter) insertIndex++;
            order.splice(insertIndex, 0, moved);
            categoryOrder = order;
            saveCategoryOrder(categoryOrder);
            suppressNextListAnimation = true;
            sortItems();
            markListChanged();
            return true;
        }

        if (dragItemIndex >= 0) {
            const li = target?.closest?.('li.item-row');
            if (!li || li.dataset.category !== dragItemCategory) return false;
            const insertAfter = li.classList.contains('drag-insert-after');
            const targetIndex = parseInt(li.dataset.index);
            if (moveItemWithinCategory(dragItemIndex, targetIndex, insertAfter)) {
                suppressNextListAnimation = true;
                render();
                markListChanged();
                return true;
            }
        }

        return false;
    }

    list.addEventListener('dragstart', function (e) {
        const dragTarget = getDragTargetFromHandle(e.target);
        if (!dragTarget) return;

        if (dragTarget.type === 'category') {
            dragCategory = dragTarget.category;
        } else {
            dragItemIndex = dragTarget.index;
            dragItemCategory = dragTarget.category;
        }
        dragTarget.element.classList.add('dragging');

        e.dataTransfer.effectAllowed = 'move';
        // 设置空数据以允许拖拽（Firefox 需要）
        e.dataTransfer.setData('text/plain', '');
    });

    list.addEventListener('dragend', function (e) {
        const categoryLi = e.target.closest('li.category');
        const itemLi = e.target.closest('li.item-row');
        if (categoryLi) {
            categoryLi.classList.remove('dragging');
            categoryLi.classList.add('drag-click-skip');
        }
        if (itemLi) itemLi.classList.remove('dragging');
        resetDragState();
    });

    list.addEventListener('dragover', function (e) {
        markDragOver(e.clientY, e.target);
        if (dragCategory || dragItemIndex >= 0) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
        }
    });

    list.addEventListener('drop', function (e) {
        e.preventDefault();
        applyDragDrop(e.target);
        resetDragState();
    });

    list.addEventListener('pointerdown', function (e) {
        const dragTarget = getDragTargetFromPress(e.target);
        if (!dragTarget) return;

        clearPressFeedback();
        pressFeedbackState = {
            pointerId: e.pointerId,
            element: dragTarget.element,
            startX: e.clientX,
            startY: e.clientY,
            timer: setTimeout(() => {
                if (pressFeedbackState?.pointerId === e.pointerId) {
                    dragTarget.element.classList.add('touch-dragging');
                }
            }, 180)
        };

        if (e.pointerType !== 'touch') return;

        touchDragState = {
            pointerId: e.pointerId,
            target: dragTarget,
            startX: e.clientX,
            startY: e.clientY,
            active: false,
            timer: null
        };

        touchDragState.timer = setTimeout(() => {
            if (!touchDragState) return;
            touchDragState.active = true;
            if (dragTarget.type === 'category') {
                dragCategory = dragTarget.category;
            } else {
                dragItemIndex = dragTarget.index;
                dragItemCategory = dragTarget.category;
            }
            dragTarget.element.classList.add('touch-dragging');
            dragTarget.element.setPointerCapture?.(e.pointerId);
        }, touchDragDelay);
    });

    list.addEventListener('pointermove', function (e) {
        if (!touchDragState || touchDragState.pointerId !== e.pointerId) return;

        const moved = Math.hypot(e.clientX - touchDragState.startX, e.clientY - touchDragState.startY);
        if (!touchDragState.active && moved > 10) {
            clearTimeout(touchDragState.timer);
            touchDragState = null;
            return;
        }

        if (!touchDragState.active) return;
        e.preventDefault();
        const target = document.elementFromPoint(e.clientX, e.clientY);
        markDragOver(e.clientY, target);
    });

    function endTouchDrag(e) {
        if (!touchDragState || touchDragState.pointerId !== e.pointerId) return;
        clearTimeout(touchDragState.timer);

        if (touchDragState.active) {
            e.preventDefault();
            const target = document.elementFromPoint(e.clientX, e.clientY);
            applyDragDrop(target);
            touchDragState.target.element.classList.add('drag-click-skip');
        }

        touchDragState = null;
        resetDragState();
    }

    list.addEventListener('pointerup', endTouchDrag);
    list.addEventListener('pointercancel', endTouchDrag);
    list.addEventListener('pointerup', clearPressFeedback);
    list.addEventListener('pointercancel', clearPressFeedback);
})();

if (LEGACY_STORAGE && localStorage.getItem(STORAGE_KEY)) {
    const keys = [STORAGE_KEY, CATEGORY_ORDER_KEY, COLLAPSED_CATEGORIES_KEY, UNCHECKED_CATEGORIES_KEY, DRAW_HISTORY_KEY, PICK_COUNTS_KEY, EATEN_COUNTS_KEY, DRAW_WEIGHTS_KEY];
    const backupKey = 'picker_before_v2_backup';
    if (!localStorage.getItem(backupKey)) localStorage.setItem(backupKey, JSON.stringify(Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)]))));
    saveDrawHistory(drawHistory);
    savePickCounts(pickCounts);
    saveEatenCounts(eatenCounts);
    saveDrawWeights(drawWeights);
}
formatAllItems();
render();
renderDrawHistory();
enableGuideAttention();
