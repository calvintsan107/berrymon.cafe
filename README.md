# Berrymoon Café — menu & online ordering

Static site with no build step. Open `index.html`, or serve the folder (`python3 -m http.server`).

| File | What it holds |
|---|---|
| `js/menu-data.js` | **The menu.** Items, prices (in thousand VND), sizes, stars, option groups (milk, sweetness, ice, add-ons, toppings). Set `soldOut: true` on an item to pause it. |
| `js/config.js` | Shop phone, hours, prep time, order types, payment methods, and `orderEndpoint`. |
| `js/cart.js` | Pricing and cart state (saved in the browser). No page code. |
| `js/app.js` | Page UI: renders the menu, item picker, cart drawer, checkout. |
| `css/styles.css` | All styles. |
| `apps-script/` | Free order receiver (Google Apps Script): saves orders to a Google Sheet and notifies the shop. |

## How ordering works

1. Customers tap a drink, pick size / milk / sweetness / ice / toppings, and add it to the order.
2. At checkout they choose pick up, dine in or delivery, a time, and payment, and enter name and phone.
3. With `orderEndpoint` empty (the default), the confirmation screen has the order text ready to send to the shop on **Zalo** (copied automatically) or **SMS**.
4. To receive orders automatically in a Google Sheet, with email and Telegram alerts, follow [`apps-script/SETUP.md`](apps-script/SETUP.md) and put the web app URL in `orderEndpoint`. If that service can't be reached or rejects the order, customers get the Zalo / SMS buttons instead.

Each order gets a code like `#BM1215-4821`. The last 20 orders and the customer's contact details are kept in their browser for future features (order history, re-order).
