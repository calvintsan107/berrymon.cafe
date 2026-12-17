/* ─────────────────────────────────────────────────────────────
   Berrymoon — shop configuration
   Edit this file to change contact details, hours or how orders
   are delivered to the shop. No build step needed.
   ───────────────────────────────────────────────────────────── */
window.BM_CONFIG = {
  shopName: 'Berrymoon Café & Brunch',

  // Phone number customers send orders to (Zalo / SMS / call).
  phone: '0827622223',
  phoneDisplay: '082 76 2222 3',
  address: '134, Ba Mươi Tháng Tư',

  // Opening hours, 24h clock, local time.
  openHour: 7,
  closeHour: 22,
  // Minutes needed to prepare an order (earliest pick-up slot).
  prepMinutes: 15,

  // Order types customers can choose at checkout.
  orderTypes: [
    { id: 'pickup',   label: 'Pick up',  hint: 'Collect at the counter' },
    { id: 'dinein',   label: 'Dine in',  hint: 'We bring it to your table' },
    { id: 'delivery', label: 'Delivery', hint: 'Delivered to your address' },
  ],

  paymentMethods: [
    { id: 'cash',     label: 'Cash' },
    { id: 'transfer', label: 'Bank transfer' },
  ],

  // OPTIONAL: URL that receives orders as JSON (POST).
  // Leave empty and customers send the order to the shop via Zalo / SMS.
  // Later this can point to e.g. a Google Apps Script web app, Formspree,
  // or your own backend, and orders arrive automatically.
  orderEndpoint: '',
};
