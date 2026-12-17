/**
 * Berrymoon — order receiver (Google Apps Script web app)
 *
 * Receives orders from the website, checks them, saves each one as a row in
 * this Google Sheet and notifies the shop by email (and Telegram, if set up).
 *
 * Setup: see apps-script/SETUP.md in the website repository.
 *
 * Optional Script Properties (Project Settings → Script Properties):
 *   NOTIFY_EMAIL        where new-order emails go (default: the sheet owner)
 *   TELEGRAM_BOT_TOKEN  Telegram bot token, to get a phone notification
 *   TELEGRAM_CHAT_ID    chat that receives the Telegram messages
 * Secrets go in Script Properties only, never in this file.
 */

const SHEET_NAME = 'Orders';
const HEADERS = ['Received', 'Code', 'Status', 'Name', 'Phone', 'Type', 'Table',
  'Address', 'Time', 'Payment', 'Items', 'Total (đ)', 'Note'];
const STATUSES = ['New', 'Preparing', 'Ready', 'Done', 'Cancelled'];

const ORDER_TYPES = { pickup: 'Pick up', dinein: 'Dine in', delivery: 'Delivery' };
const PAYMENTS = ['Cash', 'Bank transfer'];

const LIMITS = {
  bodyBytes: 20000,
  lines: 40,
  qtyPerLine: 50,
  maxTotal: 20000,          // in thousand VND (20.000.000đ)
  perPhone: 3,              // orders per phone number …
  allPhones: 60,            // … and orders in total …
  windowSeconds: 10 * 60,   // … per 10 minutes
};

/* ───────────── HTTP entry points ───────────── */

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents || '';
    if (raw.length > LIMITS.bodyBytes) return reply(false, 'Order is too large.');

    let data;
    try { data = JSON.parse(raw); } catch (err) { return reply(false, 'Invalid order.'); }

    // Bots fill in every field, people never see this one.
    if (data.website) return reply(true, 'ok', { code: 'BM-0000' });

    const order = validate(data);
    if (typeof order === 'string') return reply(false, order);

    const limited = rateLimit(order.phone);
    if (limited) return reply(false, limited);

    saveOrder(order);
    notify(order);
    return reply(true, 'Order received', { code: order.code });
  } catch (err) {
    console.error(err);
    return reply(false, 'Server error, please send your order on Zalo.');
  }
}

function doGet() {
  return reply(true, 'Berrymoon order service is running.');
}

function reply(ok, message, extra) {
  const body = Object.assign({ ok: ok, message: message }, extra || {});
  return ContentService.createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ───────────── Validation ───────────── */

function str(v, max) {
  return String(v == null ? '' : v).replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').trim().slice(0, max);
}

/** Returns a clean order object, or an error message string. */
function validate(d) {
  const c = d.customer || {};
  const name = str(c.name, 60);
  const phone = str(c.phone, 20).replace(/[\s.\-]/g, '');
  if (!name) return 'Please enter your name.';
  if (!/^(\+84|0)\d{9,10}$/.test(phone)) return 'Please enter a valid phone number.';

  const type = str(d.type, 20);
  if (!ORDER_TYPES[type]) return 'Unknown order type.';
  const address = str(d.address, 200);
  if (type === 'delivery' && !address) return 'Please enter a delivery address.';

  const payment = str(d.payment, 30);
  if (PAYMENTS.indexOf(payment) === -1) return 'Unknown payment method.';

  if (!Array.isArray(d.items) || !d.items.length) return 'Your order is empty.';
  if (d.items.length > LIMITS.lines) return 'Too many items in one order.';

  let total = 0;
  const items = [];
  for (let i = 0; i < d.items.length; i++) {
    const it = d.items[i] || {};
    const qty = Number(it.qty);
    const unit = Number(it.unitPrice);
    if (!Number.isInteger(qty) || qty < 1 || qty > LIMITS.qtyPerLine) return 'Invalid quantity.';
    if (!isFinite(unit) || unit < 0 || unit > 1000) return 'Invalid price.';
    const details = Array.isArray(it.details) ? it.details.slice(0, 20).map(x => str(x, 60)) : [];
    items.push({
      name: str(it.name, 80) || '?', size: str(it.size, 20), details: details,
      note: str(it.note, 120), qty: qty, lineTotal: unit * qty,
    });
    total += unit * qty;
  }
  if (total > LIMITS.maxTotal) return 'Order total is too large, please call us.';

  return {
    code: /^BM\d{4}-\d{4}$/.test(str(d.code, 20)) ? str(d.code, 20) : 'BM-' + Date.now().toString().slice(-6),
    name: name, phone: phone,
    type: type, typeLabel: ORDER_TYPES[type],
    table: type === 'dinein' ? str(d.table, 6) : '',
    address: type === 'delivery' ? address : '',
    timeLabel: str(d.timeLabel, 40) || 'As soon as possible',
    payment: payment,
    note: str(d.note, 300),
    items: items,
    total: total,
  };
}

/** Returns an error message when this phone (or everyone) is ordering too fast. */
function rateLimit(phone) {
  const cache = CacheService.getScriptCache();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const pKey = 'rl:' + phone, aKey = 'rl:all';
    const p = Number(cache.get(pKey) || 0), a = Number(cache.get(aKey) || 0);
    if (p >= LIMITS.perPhone) return 'You just placed several orders. Please wait a few minutes or call us.';
    if (a >= LIMITS.allPhones) return 'We are very busy right now. Please send your order on Zalo.';
    cache.put(pKey, String(p + 1), LIMITS.windowSeconds);
    cache.put(aKey, String(a + 1), LIMITS.windowSeconds);
    return '';
  } finally {
    lock.releaseLock();
  }
}

/* ───────────── Storage & notification ───────────── */

/** Stops text like "=HYPERLINK(...)" from running as a formula in the sheet. */
function safeCell(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function itemLines(o) {
  return o.items.map(it =>
    it.qty + ' × ' + it.name + (it.size ? ' (' + it.size + ')' : '') +
    (it.details.length ? ' — ' + it.details.join(', ') : '') +
    (it.note ? ' [' + it.note + ']' : '')).join('\n');
}

function vnd(thousands) {
  return (thousands * 1000).toLocaleString('vi-VN') + 'đ';
}

function saveOrder(o) {
  const sheet = getSheet();
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    sheet.appendRow([new Date(), o.code, 'New', o.name, o.phone, o.typeLabel, o.table,
      o.address, o.timeLabel, o.payment, itemLines(o), o.total * 1000, o.note].map(safeCell));
  } finally {
    lock.releaseLock();
  }
}

function orderText(o) {
  return [
    'New order #' + o.code,
    o.name + ' · ' + o.phone,
    o.typeLabel + (o.table ? ' (table ' + o.table + ')' : '') + ' · ' + o.timeLabel,
    o.address ? 'Address: ' + o.address : null,
    'Payment: ' + o.payment,
    '',
    itemLines(o),
    '',
    'TOTAL: ' + vnd(o.total),
    o.note ? 'Note: ' + o.note : null,
  ].filter(l => l !== null).join('\n');
}

function notify(o) {
  const props = PropertiesService.getScriptProperties();
  const text = orderText(o);

  const email = props.getProperty('NOTIFY_EMAIL') || Session.getEffectiveUser().getEmail();
  try {
    MailApp.sendEmail(email, '🍵 Berrymoon order #' + o.code + ' — ' + vnd(o.total), text);
  } catch (err) { console.error('Email failed', err); }

  const token = props.getProperty('TELEGRAM_BOT_TOKEN');
  const chat = props.getProperty('TELEGRAM_CHAT_ID');
  if (token && chat) {
    try {
      UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        payload: JSON.stringify({ chat_id: chat, text: '🍵 ' + text }),
      });
    } catch (err) { console.error('Telegram failed', err); }
  }
}

/* ───────────── Sheet setup ───────────── */

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || setup();
}

/** Run once from the editor: creates the Orders sheet and asks for permissions. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setBackground('#5a7a3a').setFontColor('#faf6ef');
  sheet.setFrozenRows(1);
  sheet.getRange('A2:A').setNumberFormat('dd/MM HH:mm');
  sheet.getRange('L2:L').setNumberFormat('#,##0"đ"');
  sheet.getRange('K2:K').setWrap(true);
  sheet.getRange('C2:C').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
  sheet.setColumnWidth(11, 320);
  // Highlight new orders until staff change their status.
  const rule = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=$C2="New"').setBackground('#fbefd9')
    .setRanges([sheet.getRange('A2:M')]).build();
  sheet.setConditionalFormatRules([rule]);
  // Touch the services once so the permission prompt covers them.
  MailApp.getRemainingDailyQuota();
  return sheet;
}

/** Run from the editor to check email (and Telegram) notifications work. */
function sendTestNotification() {
  notify({
    code: 'TEST', name: 'Test', phone: '0900000000', typeLabel: 'Pick up', table: '',
    address: '', timeLabel: 'Now', payment: 'Cash', note: 'Test from the script editor',
    items: [{ name: 'Matcha Latte', size: 'Large', details: [], note: '', qty: 1, lineTotal: 45 }],
    total: 45,
  });
}
