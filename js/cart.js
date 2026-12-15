/* ─────────────────────────────────────────────────────────────
   Berrymoon — menu lookup, pricing and cart state
   No DOM code here, so it can be reused (e.g. by a future
   staff dashboard or a backend that re-checks prices).
   ───────────────────────────────────────────────────────────── */
(function () {
  const MENU = window.BM_MENU;
  const STORAGE_KEY = 'berrymoon.cart.v1';

  /* ── Menu index ── */
  const items = {};
  const allSections = [...MENU.drinkTabs, { categories: MENU.brunch }];
  allSections.forEach(sec => sec.categories.forEach(cat => cat.items.forEach(it => {
    if (it.id) items[it.id] = it;
  })));

  function getItem(id) { return items[id] || null; }
  function sizesOf(item) { return Object.keys(item.prices); }

  function optionPrice(opt, size) {
    if (typeof opt.price === 'number') return opt.price;
    return opt.price[size] ?? opt.price.one ?? 0;
  }

  function findOption(groupId, optId) {
    const g = MENU.optionGroups[groupId];
    return g && g.options.find(o => o.id === optId);
  }

  /* selection = { size, variant, choices: { groupId: optId | [optId] }, note, qty } */
  function unitPrice(item, selection) {
    let price = item.prices[selection.size] || 0;
    for (const [groupId, val] of Object.entries(selection.choices || {})) {
      [].concat(val).forEach(optId => {
        const opt = findOption(groupId, optId);
        if (opt) price += optionPrice(opt, selection.size);
      });
    }
    return price;
  }

  /* Human readable list of the non-default choices for a line */
  function describe(item, line) {
    const parts = [];
    if (line.variant) parts.push(line.variant);
    for (const groupId of item.options || []) {
      const g = MENU.optionGroups[groupId];
      const val = line.choices && line.choices[groupId];
      if (!g || val == null) continue;
      [].concat(val).forEach(optId => {
        if (g.type === 'single' && optId === g.default) return;
        const opt = findOption(groupId, optId);
        if (!opt) return;
        const p = optionPrice(opt, line.size);
        parts.push((g.type === 'multi' ? '+ ' : '') + opt.name + (p ? ` (+${p})` : ''));
      });
    }
    return parts;
  }

  /* ── Cart ── */
  let lines = load();
  const listeners = [];

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      // drop lines whose item no longer exists or is sold out
      return saved.filter(l => getItem(l.id) && !getItem(l.id).soldOut && getItem(l.id).prices[l.size] != null);
    } catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(lines)); } catch (e) { /* private mode */ }
    listeners.forEach(fn => fn(lines));
  }

  function lineKey(id, sel) {
    const choices = Object.keys(sel.choices || {}).sort()
      .map(k => k + ':' + [].concat(sel.choices[k]).sort().join(','));
    return [id, sel.size, sel.variant || '', choices.join('|'), (sel.note || '').trim()].join('#');
  }

  function add(id, sel) {
    const item = getItem(id);
    if (!item || item.soldOut) return;
    const key = lineKey(id, sel);
    const qty = Math.max(1, sel.qty || 1);
    const existing = lines.find(l => l.key === key);
    if (existing) existing.qty += qty;
    else lines.push({ key, id, size: sel.size, variant: sel.variant || '', choices: sel.choices || {}, note: (sel.note || '').trim(), qty });
    save();
  }

  function setQty(key, qty) {
    const l = lines.find(x => x.key === key);
    if (!l) return;
    if (qty <= 0) lines = lines.filter(x => x.key !== key);
    else l.qty = qty;
    save();
  }

  function clear() { lines = []; save(); }

  function lineTotal(l) { return unitPrice(getItem(l.id), l) * l.qty; }
  function total() { return lines.reduce((s, l) => s + lineTotal(l), 0); }
  function count() { return lines.reduce((s, l) => s + l.qty, 0); }

  function formatVND(thousands) {
    return (thousands * 1000).toLocaleString('vi-VN') + 'đ';
  }

  window.BM = {
    getItem, sizesOf, optionPrice, findOption, unitPrice, describe, formatVND,
    cart: {
      get lines() { return lines; },
      add, setQty, clear, total, count, lineTotal,
      onChange(fn) { listeners.push(fn); },
    },
  };
})();
