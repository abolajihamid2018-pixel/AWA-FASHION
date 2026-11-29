# AWA Fashion · Africa Grace. Global Style.

The AWA Fashion website. Plain HTML, CSS and vanilla JavaScript: one `index.html` plus `assets/`, with no build step. Hosted on Vercel at https://awa-fashion.vercel.app (every push to `main` goes live).

## What is on the site

- **Hero**, **Shop by collection** tiles, **Featured looks** (stacking cards) and **The Signature**.
- **Collection**: every piece from AWA's 2026 catalogues (Kaftans & Agbada, The Monogram Collection, Trousers & Shorts, Slides & Sandals) plus the original store listing. Search, collection filters, and a page for each piece at `#/piece/<slug>` with colour, size, quantity, size guide, related pieces, Add to bag and Order on WhatsApp.
- **Bag**: change quantities, remove items, subtotal. Price-on-request pieces can go in the bag too; they are ordered on WhatsApp.
- **Checkout**: customer and delivery details (or pickup at the store), order summary, then Paystack (when every item has a price and `PAYSTACK_KEY` is set) or WhatsApp. Either way the customer gets an AWA receipt or order summary with an order reference, which they can save or print.
- **Custom tailoring**: category, starting piece, fabric and style, fit, embroidery, measurements (cm or inches), up to 6 reference photos, and notes. On phones that support it, the photos are shared to WhatsApp with the message; elsewhere WhatsApp opens with the message and the customer attaches the photos there.
- **AWA Monogram**: the in-house embroidery service.
- **Track your order**: order status, payment status and delivery status, read from Firebase.

## Settings (top of the script in `index.html`)

| Setting | What it does |
|---|---|
| `WHATSAPP_NUMBER` | Number every WhatsApp link goes to |
| `CATALOGUE` | The catalogue pieces: name, colour(s) and three details, in catalogue order. Photos are `assets/img/cat/<collection>-NN.webp` |
| `pieces` | The full list. Each piece has `price` (naira, or `null` for "Price on request"), `col`, `sizes`, `unavail`, `tag` and `imgs` |
| `SIGNATURE`, `EDIT` | The featured piece and the five stacking-card looks |
| `PAYSTACK_KEY` | Paystack **public** key (`pk_test_...` or `pk_live_...`). Empty turns card payment off |
| `FIREBASE` | Firebase web config for order tracking |

Never put the Paystack secret key (`sk_...`) in this file. The public key is safe to publish.

## Paystack

1. dashboard.paystack.com, then Settings, then API Keys & Webhooks.
2. Copy the public key into `PAYSTACK_KEY`. Use the test key first and pay with Paystack's test cards.
3. When the business is verified, swap in the live key (`pk_live_...`).

After a successful payment the customer sees their reference (`AWA_` plus a number), the order is saved to Firebase with status `Processing`, and they can send a confirmation on WhatsApp.

## Firebase order tracking

**One-time step: publish the Firestore rules.** In console.firebase.google.com, open the project, then Firestore Database, then Rules, paste this and click Publish:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /orders/{orderId} {
      allow create: if true;
      allow get: if true;
      allow list, update, delete: if false;
    }
  }
}
```

These let the site create an order and let a customer read only the one order whose exact reference they type. Nobody can list, edit or delete orders from the site.

**Orders saved by the site:** each checkout (Paystack or WhatsApp) saves an order under its reference (`AWA-` plus 8 characters) with `status`, `paymentStatus`, `deliveryStatus`, the items and the customer's details.

**Updating an order:** in the Firebase Console open Firestore Database, then `orders`, then the reference, and change:
- `status`: `Order received`, `Confirmed`, `In production`, `Shipped` or `Delivered` (older values `Processing`, `In Production` and `Completed` still work)
- `paymentStatus`: for example `Not paid yet` or `Paid`
- `deliveryStatus`: for example `Not shipped yet`, `On the way` or `Delivered`

A `Paid` status written by the site comes from the customer's browser. Before shipping, always confirm the payment in your Paystack dashboard.

**WhatsApp orders:** add a document in `orders` yourself. Use the reference you give the customer as the document ID and add `status`, `total` (number) and `items` fields. They can then track it the same way.

To move tracking to another Firebase project (for example your brother's), replace the `FIREBASE` object with that project's web config and publish the same rules there.

## Images

Catalogue photos in `assets/img/cat/` are cut from AWA's 2026 catalogue PDFs (a full size and a `-sm` card size). The older images in `assets/img/` are crops from Instagram.

## Preview locally

```
npx http-server -p 8080
```
