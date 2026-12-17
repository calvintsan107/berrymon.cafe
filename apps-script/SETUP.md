# Receiving orders automatically (Google Apps Script)

Once this is set up, every order placed on the website:

- is saved as a new row in a Google Sheet (status **New**, highlighted until staff change it),
- sends an email to the shop,
- optionally sends a Telegram message to the shop phone.

Customers see "We've received your order". If the service can't be reached or rejects the order, they get the Zalo / SMS buttons instead, so no order is lost.

It's free with a normal Google account. Setup takes about 10 minutes.

## 1. Create the sheet and script

1. Sign in to the Google account the shop will use. Create a new Google Sheet named, for example, **Berrymoon Orders**.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete what's in `Code.gs`, then paste in the whole of [`Code.gs`](Code.gs) from this folder. Click **Save**.
4. In the function menu at the top, choose **`setup`** and click **Run**.
   Google will ask for permission. Choose your account, then **Advanced → Go to (project name) → Allow**. This warning appears for every personal script.
   The sheet now has an **Orders** tab with column headings.
5. Optional: choose **`sendTestNotification`** and click **Run**. You should get a test email.

## 2. Publish it as a web app

1. Click **Deploy → New deployment**, click the gear icon, and choose **Web app**.
2. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone. This is needed so customers' browsers can send orders. It does not give anyone access to your sheet.
3. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.

## 3. Connect the website

In `js/config.js`, paste the URL:

```js
orderEndpoint: 'https://script.google.com/macros/s/XXXXXXXX/exec',
```

Commit and publish the site. Then place a test order and check that a row appears in the sheet.

> **Changing the script later:** after editing `Code.gs`, use **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. This keeps the same URL. **New deployment** would create a different URL.

## 4. Optional: Telegram notifications on the shop phone

1. In Telegram, message **@BotFather**, send `/newbot`, and follow the steps. Copy the **bot token** it gives you.
2. Send any message to your new bot. Then open `https://api.telegram.org/bot<TOKEN>/getUpdates` in a browser and copy the number after `"chat":{"id":`.
   For a staff group instead, add the bot to the group, send a message there, and use the group's id, which starts with `-`.
3. In Apps Script, go to **Project Settings (gear) → Script Properties** and add:
   - `TELEGRAM_BOT_TOKEN` = the token
   - `TELEGRAM_CHAT_ID` = the chat id
4. Run `sendTestNotification` again.

To send order emails to a different address, add a property `NOTIFY_EMAIL`.

Keep the bot token only in Script Properties. Never put it in `Code.gs` or the website.

## What protects it

| Risk | Protection |
|---|---|
| Strangers reading orders | Orders are kept only in your private sheet. The web app can receive orders but can't be used to read them. |
| Junk or broken orders | The server checks every field: name, Vietnamese phone format, order type, payment, quantities, price limits and text lengths. |
| Spam bots | A hidden form field bots fill in, and limits of 3 orders per phone and 60 orders in total per 10 minutes. |
| Sheet formula tricks | Any text starting with `=`, `+`, `-` or `@` is stored as plain text. |
| Overloading | Requests larger than 20 KB are rejected. |

**Prices:** the total comes from the customer's browser, and someone technical could change it. Payment happens at the counter, so staff should charge by the menu. If you add online payment later, move price checking to the server first.

**Limits of the free Google account:** about 100 notification emails a day, and roughly 20,000 web requests a day. That's plenty for a café. Telegram messages have no practical limit.
