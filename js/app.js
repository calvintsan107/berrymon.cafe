/* ─────────────────────────────────────────────────────────────
   Berrymoon — page UI: menu rendering, item picker, cart, checkout
   ───────────────────────────────────────────────────────────── */
(function () {
  const MENU = window.BM_MENU;
  const CFG = window.BM_CONFIG;
  const { cart } = window.BM;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const stars = n => n ? ' ' + '★'.repeat(n) : '';

  /* ══════════════ MENU RENDERING ══════════════ */

  function priceCells(item) {
    // keep the two-column (small · large) alignment of the original menu
    const p = item.prices;
    if (p.one != null) return `<span class="price">${p.one}</span>`;
    return `<span class="price">${p.S ?? '—'}</span><span class="price">${p.L ?? '—'}</span>`;
  }

  function addButton(id, label = 'Add') {
    const item = BM.getItem(id);
    if (item.soldOut) return `<span class="sold-out">Sold out</span>`;
    return `<button class="add-btn" data-add="${id}" aria-label="${label} ${esc(item.name)}">+</button>`;
  }

  function renderDrinks() {
    const root = $('#drinks-menu');
    const tabs = MENU.drinkTabs.map((t, i) =>
      `<button class="menu-tab${i ? '' : ' active'}" role="tab" aria-selected="${!i}" data-tab="${t.id}">${esc(t.tab)}</button>`).join('');

    const panels = MENU.drinkTabs.map((t, i) => {
      let body;
      if (t.layout === 'cards') {
        const cards = t.categories[0].items.map(entry => {
          const item = entry.ref ? BM.getItem(entry.ref) : entry;
          const p = item.prices;
          const price = p.one ?? [p.S, p.L].filter(x => x != null).join(' / ');
          return `
            <div class="sig-card" data-add="${item.id}" tabindex="0" role="button" aria-label="Order ${esc(item.name)}">
              <div class="sig-card-img"><div class="sig-card-img-bg"></div><span>${entry.emoji || '🍵'}</span></div>
              <div class="sig-card-body">
                <div class="sig-card-name">${esc(entry.label || item.name)}</div>
                <div class="sig-card-ingredients">${esc(entry.desc || '')}</div>
                <div class="sig-card-foot"><span class="sig-card-price">${price}</span>${addButton(item.id)}</div>
              </div>
            </div>`;
        }).join('');
        body = `<p class="tab-intro">${esc(t.intro || '')}</p><div class="signature-grid">${cards}</div>`;
      } else {
        body = t.categories.map(cat => `
          <div class="menu-category">
            <div class="menu-category-title">${esc(cat.title)}${cat.subtitle ? ` <span class="cat-sub">${esc(cat.subtitle)}</span>` : ''}</div>
            <div class="menu-items">
              ${cat.items.map(it => `
                <div class="menu-item${it.soldOut ? ' is-sold-out' : ''}" data-add="${it.soldOut ? '' : it.id}">
                  <span class="item-name">${esc(it.name)}${stars(it.stars)}</span>
                  <span class="item-prices">${priceCells(it)}${addButton(it.id)}</span>
                </div>`).join('')}
            </div>
            ${cat.note ? `<div class="menu-note">${esc(cat.note)}</div>` : ''}
          </div>`).join('');
      }
      return `<div id="${t.id}" class="menu-panel${i ? '' : ' active'}" role="tabpanel">${body}</div>`;
    }).join('');

    root.innerHTML = `<div class="menu-tabs reveal" role="tablist">${tabs}</div>${panels}`;
  }

  function renderBrunch() {
    $('#brunch-menu').innerHTML = MENU.brunch.map(cat => `
      <div class="menu-category reveal">
        <div class="menu-category-title">${esc(cat.title)}</div>
        <div class="bakery-grid">
          ${cat.items.map(it => `
            <div class="bakery-card${it.soldOut ? ' is-sold-out' : ''}">
              <div class="bakery-emoji">${it.emoji || '🥐'}</div>
              <div class="bakery-name">${esc(it.name)}</div>
              <div class="bakery-price">${it.prices.one}</div>
              ${it.soldOut ? '<span class="sold-out">Sold out</span>'
                : `<button class="pill-btn" data-add="${it.id}">Add to order</button>`}
            </div>`).join('')}
        </div>
      </div>`).join('');
  }

  function switchTab(id) {
    $$('.menu-panel').forEach(p => p.classList.toggle('active', p.id === id));
    $$('.menu-tab').forEach(t => {
      const on = t.dataset.tab === id;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on);
    });
  }

  /* ══════════════ OVERLAYS ══════════════ */

  let lastFocus = null;
  function openOverlay(el) {
    lastFocus = document.activeElement;
    el.hidden = false;
    document.body.classList.add('no-scroll');
    requestAnimationFrame(() => el.classList.add('open'));
    const f = el.querySelector('input, select, textarea, button:not(.overlay-close)') || el.querySelector('button');
    f && f.focus({ preventScroll: true });
  }
  function closeOverlay(el) {
    el.classList.remove('open');
    setTimeout(() => { el.hidden = true; }, 250);
    if (!$$('.overlay.open').length) document.body.classList.remove('no-scroll');
    lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true });
  }

  /* ══════════════ ITEM PICKER ══════════════ */

  const itemModal = $('#item-modal');
  let picking = null; // { item, sel }

  function openItem(id) {
    const item = BM.getItem(id);
    if (!item || item.soldOut) return;
    const sizes = BM.sizesOf(item);
    const hasChoices = sizes.length > 1 || item.variant || (item.options && item.options.length);

    if (!hasChoices) { // pastries etc. — add straight away
      cart.add(id, { size: sizes[0], qty: 1 });
      toast(`Added ${item.name}`);
      return;
    }

    const choices = {};
    (item.options || []).forEach(g => {
      const grp = MENU.optionGroups[g];
      choices[g] = grp.type === 'single' ? grp.default : [];
    });
    picking = {
      item,
      sel: { size: sizes.includes('L') ? 'L' : sizes[0], variant: item.variant ? item.variant.options[0] : '', choices, note: '', qty: 1 },
    };
    renderItemModal();
    openOverlay(itemModal);
  }

  function renderItemModal() {
    const { item, sel } = picking;
    const sizes = BM.sizesOf(item);

    const radio = (name, value, label, checked, extra = '') =>
      `<label class="chip"><input type="radio" name="${name}" value="${esc(value)}" ${checked ? 'checked' : ''}><span>${esc(label)}${extra}</span></label>`;

    let html = '';
    if (sizes.length > 1) {
      html += `<fieldset class="opt-group"><legend>Size</legend><div class="chips">
        ${sizes.map(s => radio('size', s, MENU.sizes[s], sel.size === s, ` <em>${item.prices[s]}</em>`)).join('')}
      </div></fieldset>`;
    }
    if (item.variant) {
      html += `<fieldset class="opt-group"><legend>${esc(item.variant.title)}</legend><div class="chips">
        ${item.variant.options.map(v => radio('variant', v, v, sel.variant === v)).join('')}
      </div></fieldset>`;
    }
    (item.options || []).forEach(gid => {
      const g = MENU.optionGroups[gid];
      html += `<fieldset class="opt-group"><legend>${esc(g.title)}${g.type === 'multi' ? ' <small>optional</small>' : ''}</legend><div class="chips">
        ${g.options.map(o => {
          const p = BM.optionPrice(o, sel.size);
          const extra = p ? ` <em>+${p}</em>` : '';
          if (g.type === 'single') return radio('g-' + gid, o.id, o.name, sel.choices[gid] === o.id, extra);
          return `<label class="chip"><input type="checkbox" name="g-${gid}" value="${o.id}" ${sel.choices[gid].includes(o.id) ? 'checked' : ''}><span>${esc(o.name)}${extra}</span></label>`;
        }).join('')}
      </div></fieldset>`;
    });
    html += `<label class="opt-group note-field"><span class="legend">Note for the barista <small>optional</small></span>
      <input type="text" name="note" maxlength="120" placeholder="e.g. extra hot, separate cream…" value="${esc(sel.note)}"></label>`;

    $('#item-title').textContent = item.name + stars(item.stars);
    $('#item-desc').textContent = item.desc || '';
    $('#item-options').innerHTML = html;
    updateItemTotal();
  }

  function readItemForm() {
    const { item, sel } = picking;
    const form = $('#item-options');
    const val = name => { const el = form.querySelector(`input[name="${name}"]:checked`); return el && el.value; };
    sel.size = val('size') || sel.size;
    sel.variant = val('variant') || sel.variant;
    (item.options || []).forEach(gid => {
      if (MENU.optionGroups[gid].type === 'single') sel.choices[gid] = val('g-' + gid) || sel.choices[gid];
      else sel.choices[gid] = $$(`input[name="g-${gid}"]:checked`, form).map(i => i.value);
    });
    sel.note = form.querySelector('input[name="note"]').value;
  }

  function updateItemTotal() {
    const { item, sel } = picking;
    $('#item-qty').textContent = sel.qty;
    $('#item-add').textContent = `Add ${sel.qty} · ${BM.formatVND(BM.unitPrice(item, sel) * sel.qty)}`;
  }

  $('#item-options').addEventListener('change', e => {
    const sizeChanged = e.target.name === 'size';
    readItemForm();
    if (sizeChanged) renderItemModal(); // option prices can depend on size
    else updateItemTotal();
  });
  $('#item-options').addEventListener('input', e => { if (e.target.name === 'note') readItemForm(); });
  $('#item-minus').addEventListener('click', () => { picking.sel.qty = Math.max(1, picking.sel.qty - 1); updateItemTotal(); });
  $('#item-plus').addEventListener('click', () => { picking.sel.qty = Math.min(50, picking.sel.qty + 1); updateItemTotal(); });
  $('#item-add').addEventListener('click', () => {
    readItemForm();
    cart.add(picking.item.id, picking.sel);
    closeOverlay(itemModal);
    toast(`Added ${picking.sel.qty} × ${picking.item.name}`);
  });

  /* ══════════════ CART DRAWER ══════════════ */

  const drawer = $('#cart-drawer');
  let view = 'cart';

  function showView(v) {
    view = v;
    $$('.drawer-view', drawer).forEach(el => { el.hidden = el.dataset.view !== v; });
    $('#drawer-title').textContent = { cart: 'Your order', checkout: 'Checkout', done: 'Thank you!' }[v];
    $('#drawer-back').hidden = v !== 'checkout';
    $('#cart-footer').hidden = v !== 'cart' || !cart.lines.length;
    if (v === 'checkout') prepareCheckout();
    drawer.querySelector('.drawer-body').scrollTop = 0;
  }

  function openCart() { if (view === 'done') showView('cart'); renderCart(); openOverlay(drawer); }

  function renderCart() {
    const lines = cart.lines;
    const list = $('#cart-lines');
    if (!lines.length) {
      list.innerHTML = `<div class="cart-empty"><div class="cart-empty-icon">🍵</div>
        <p>Your order is empty.</p><button class="pill-btn" data-close>Browse the menu</button></div>`;
    } else {
      list.innerHTML = lines.map(l => {
        const item = BM.getItem(l.id);
        const sizes = BM.sizesOf(item);
        const details = BM.describe(item, l);
        return `<div class="cart-line">
          <div class="cart-line-main">
            <div class="cart-line-name">${esc(item.name)}${sizes.length > 1 ? ` <span class="size-tag">${MENU.sizes[l.size]}</span>` : ''}</div>
            ${details.length ? `<div class="cart-line-opts">${details.map(esc).join(' · ')}</div>` : ''}
            ${l.note ? `<div class="cart-line-note">“${esc(l.note)}”</div>` : ''}
          </div>
          <div class="cart-line-side">
            <div class="cart-line-price">${BM.formatVND(cart.lineTotal(l))}</div>
            <div class="qty qty-sm">
              <button data-qty="${esc(l.key)}" data-d="-1" aria-label="Remove one">−</button>
              <span>${l.qty}</span>
              <button data-qty="${esc(l.key)}" data-d="1" aria-label="Add one">+</button>
            </div>
          </div>
        </div>`;
      }).join('');
    }
    $('#cart-total').textContent = BM.formatVND(cart.total());
    $('#checkout-total').textContent = BM.formatVND(cart.total());
    $('#cart-footer').hidden = view !== 'cart' || !lines.length;
    if (!lines.length && view === 'checkout') showView('cart');
  }

  function updateBadges() {
    const n = cart.count();
    $$('.cart-count').forEach(el => { el.textContent = n; });
    $('#cart-fab').classList.toggle('show', n > 0);
    $('#fab-total').textContent = BM.formatVND(cart.total());
  }

  cart.onChange(() => { updateBadges(); if (!drawer.hidden) renderCart(); });

  drawer.addEventListener('click', e => {
    const q = e.target.closest('[data-qty]');
    if (q) {
      const l = cart.lines.find(x => x.key === q.dataset.qty);
      if (l) cart.setQty(l.key, l.qty + Number(q.dataset.d));
    }
  });
  $('#to-checkout').addEventListener('click', () => showView('checkout'));
  $('#drawer-back').addEventListener('click', () => showView('cart'));

  /* ══════════════ CHECKOUT ══════════════ */

  const pad = n => String(n).padStart(2, '0');
  const isOpenAt = d => d.getHours() >= CFG.openHour && d.getHours() < CFG.closeHour;

  function timeSlots() {
    const now = new Date();
    const slots = [];
    const make = (day, label) => {
      const start = new Date(day); start.setHours(CFG.openHour, CFG.prepMinutes, 0, 0);
      const earliest = new Date(Math.max(start, now.getTime() + CFG.prepMinutes * 60000));
      earliest.setMinutes(Math.ceil(earliest.getMinutes() / 15) * 15, 0, 0);
      const end = new Date(day); end.setHours(CFG.closeHour, 0, 0, 0);
      for (let t = earliest; t < end; t = new Date(t.getTime() + 15 * 60000)) {
        slots.push({ value: t.toISOString(), label: `${label} ${pad(t.getHours())}:${pad(t.getMinutes())}` });
      }
    };
    make(now, 'Today');
    if (slots.length < 8) { const tmr = new Date(now); tmr.setDate(tmr.getDate() + 1); make(tmr, 'Tomorrow'); }
    return slots;
  }

  function prepareCheckout() {
    const open = isOpenAt(new Date());
    $('#closed-banner').hidden = open;
    $('#closed-banner').textContent =
      `We're closed right now (open ${CFG.openHour}:00 – ${CFG.closeHour}:00). Choose a time and we'll have it ready.`;
    const sel = $('#f-time');
    const prev = sel.value;
    sel.innerHTML = (open ? '<option value="asap">As soon as possible</option>' : '') +
      timeSlots().map(s => `<option value="${s.value}">${s.label}</option>`).join('');
    if ([...sel.options].some(o => o.value === prev)) sel.value = prev;
    syncOrderType();
  }

  function syncOrderType() {
    const type = $('input[name="type"]:checked', $('#checkout-form')).value;
    $('#row-table').hidden = type !== 'dinein';
    $('#row-address').hidden = type !== 'delivery';
    $('#f-address').required = type === 'delivery';
    $('#time-label').textContent = type === 'delivery' ? 'Delivery time' : type === 'dinein' ? 'Serve at' : 'Pick-up time';
  }

  function renderCheckoutChoices() {
    $('#type-chips').innerHTML = CFG.orderTypes.map((t, i) =>
      `<label class="chip chip-block"><input type="radio" name="type" value="${t.id}" ${i ? '' : 'checked'}>
        <span><strong>${esc(t.label)}</strong><small>${esc(t.hint)}</small></span></label>`).join('');
    $('#pay-chips').innerHTML = CFG.paymentMethods.map((p, i) =>
      `<label class="chip"><input type="radio" name="payment" value="${p.id}" ${i ? '' : 'checked'}><span>${esc(p.label)}</span></label>`).join('');
  }

  // restore contact details from the last order
  const PROFILE_KEY = 'berrymoon.profile.v1';
  function loadProfile() {
    try {
      const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
      if (p.name) $('#f-name').value = p.name;
      if (p.phone) $('#f-phone').value = p.phone;
      if (p.address) $('#f-address').value = p.address;
    } catch (e) { /* ignore */ }
  }

  function buildOrder(form) {
    const fd = new FormData(form);
    const now = new Date();
    const type = CFG.orderTypes.find(t => t.id === fd.get('type'));
    const timeVal = fd.get('time');
    const timeLabel = timeVal === 'asap' ? 'As soon as possible' : $('#f-time').selectedOptions[0].textContent;
    const code = `BM${pad(now.getMonth() + 1)}${pad(now.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;

    return {
      code,
      createdAt: now.toISOString(),
      customer: { name: fd.get('name').trim(), phone: fd.get('phone').trim() },
      type: type.id, typeLabel: type.label,
      table: fd.get('table') || '',
      address: (fd.get('address') || '').trim(),
      time: timeVal, timeLabel,
      payment: CFG.paymentMethods.find(p => p.id === fd.get('payment')).label,
      note: (fd.get('note') || '').trim(),
      items: cart.lines.map(l => {
        const item = BM.getItem(l.id);
        return {
          id: l.id, name: item.name,
          size: BM.sizesOf(item).length > 1 ? MENU.sizes[l.size] : '',
          details: BM.describe(item, l), note: l.note, qty: l.qty,
          unitPrice: BM.unitPrice(item, l), lineTotal: cart.lineTotal(l),
        };
      }),
      total: cart.total(),
    };
  }

  function orderText(o) {
    const lines = [
      `🍵 BERRYMOON ORDER #${o.code}`,
      `Name: ${o.customer.name}`,
      `Phone: ${o.customer.phone}`,
      `Type: ${o.typeLabel}${o.type === 'dinein' && o.table ? ` (table ${o.table})` : ''}`,
    ];
    if (o.type === 'delivery') lines.push(`Address: ${o.address}`);
    lines.push(`Time: ${o.timeLabel}`, `Payment: ${o.payment}`, '──────────');
    o.items.forEach(it => {
      lines.push(`${it.qty} × ${it.name}${it.size ? ` (${it.size})` : ''} — ${BM.formatVND(it.lineTotal)}`);
      if (it.details.length) lines.push(`   ${it.details.join(', ')}`);
      if (it.note) lines.push(`   Note: ${it.note}`);
    });
    lines.push('──────────', `TOTAL: ${BM.formatVND(o.total)}`);
    if (o.note) lines.push(`Note: ${o.note}`);
    return lines.join('\n');
  }

  async function submitOrder(e) {
    e.preventDefault();
    const form = e.target;
    const phone = $('#f-phone');
    const digits = phone.value.replace(/[\s.-]/g, '');
    phone.setCustomValidity(/^(\+84|0)\d{9,10}$/.test(digits) ? '' : 'Please enter a valid Vietnamese phone number');
    if (!form.reportValidity() || !cart.lines.length) return;

    const order = buildOrder(form);
    const text = orderText(order);
    const btn = $('#place-order');
    btn.disabled = true;

    let sent = false, problem = '';
    if (CFG.orderEndpoint) {
      btn.textContent = 'Sending…';
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 20000);
      try {
        // text/plain keeps this a "simple" request, which Google Apps Script accepts cross-site
        const res = await fetch(CFG.orderEndpoint, {
          method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ ...order, website: form.elements.website.value }),
          signal: abort.signal,
        });
        const reply = await res.json().catch(() => ({}));
        sent = res.ok && reply.ok === true;
        if (!sent) problem = reply.message || '';
      } catch (err) { sent = false; }
      clearTimeout(timer);
      if (!sent && !problem) problem = "We couldn't reach the shop automatically.";
    }
    btn.disabled = false;
    btn.textContent = 'Place order';

    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: order.customer.name, phone: order.customer.phone, address: order.address }));
      const hist = JSON.parse(localStorage.getItem('berrymoon.orders.v1') || '[]');
      hist.unshift(order);
      localStorage.setItem('berrymoon.orders.v1', JSON.stringify(hist.slice(0, 20)));
    } catch (err) { /* ignore */ }

    showDone(order, text, sent, problem);
    cart.clear();
  }

  function showDone(order, text, sent, problem) {
    $('#done-problem').hidden = !problem;
    $('#done-problem').textContent = problem ? `${problem} You can still send your order to us below.` : '';
    $('#done-code').textContent = '#' + order.code;
    $('#done-total').textContent = BM.formatVND(order.total);
    $('#done-sent').hidden = !sent;
    $('#done-send').hidden = sent;
    $('#done-text').textContent = text;
    $('#btn-sms').href = `sms:${CFG.phone}?&body=${encodeURIComponent(text)}`;
    $('#btn-zalo').dataset.text = text;
    $('#btn-copy').dataset.text = text;
    showView('done');
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    }
  }

  $('#btn-zalo').addEventListener('click', async e => {
    await copy(e.currentTarget.dataset.text);
    toast('Order copied — paste it in the Zalo chat');
    window.open(`https://zalo.me/${CFG.phone}`, '_blank', 'noopener');
  });
  $('#btn-copy').addEventListener('click', async e => {
    toast(await copy(e.currentTarget.dataset.text) ? 'Order copied' : 'Could not copy — please select the text');
  });

  $('#checkout-form').addEventListener('change', e => { if (e.target.name === 'type') syncOrderType(); });
  $('#f-phone').addEventListener('input', e => e.target.setCustomValidity(''));
  $('#checkout-form').addEventListener('submit', submitOrder);

  /* ══════════════ TOAST ══════════════ */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ══════════════ GLOBAL EVENTS ══════════════ */

  document.addEventListener('click', e => {
    const tab = e.target.closest('[data-tab]');
    if (tab) return switchTab(tab.dataset.tab);

    if (e.target.closest('[data-open-cart]')) return openCart();

    const closer = e.target.closest('[data-close]');
    if (closer) return closeOverlay(closer.closest('.overlay'));
    if (e.target.classList.contains('overlay')) return closeOverlay(e.target);

    const add = e.target.closest('[data-add]');
    if (add && add.dataset.add) openItem(add.dataset.add);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const open = $$('.overlay.open').pop();
      if (open) closeOverlay(open);
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.sig-card[data-add]')) {
      e.preventDefault();
      openItem(e.target.dataset.add);
    }
  });

  /* ══════════════ INIT ══════════════ */
  renderDrinks();
  renderBrunch();
  renderCheckoutChoices();
  loadProfile();
  updateBadges();
  $$('.shop-phone').forEach(el => { el.textContent = CFG.phoneDisplay; });

  // Scroll reveal (must run after rendering so new elements are observed)
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        setTimeout(() => entry.target.classList.add('visible'), 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  $$('.reveal').forEach(el => observer.observe(el));
})();
