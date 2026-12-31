# RackTag

Warehouse QR label generator deployed on Vercel with optional usage analytics, billing, audit export, and a labels API. Scan tab Speak mode turns a spoken payload or warehouse phrase into a QR label.

## Usage analytics (database)

RackTag can store anonymous usage events in **Vercel Postgres** when users opt in (footer checkbox, on by default).

### Setup on Vercel

1. Open your project in the [Vercel Dashboard](https://vercel.com/dashboard).
2. Go to **Storage** → **Create Database** → **Postgres** (Neon).
3. Connect the database to the RackTag project.
4. Open the database **Query** tab and run `sql/init.sql` (optional — the API also creates tables automatically).
5. Set env vars from `.env.example` (optional Stripe keys).
6. Redeploy the project.

Vercel injects `POSTGRES_URL` automatically. Without it, the app still works; analytics requests return `503` and are ignored in the browser.

## Admin

| Route | Purpose |
|-------|---------|
| `/admin/insights` | Demand validation dashboard (`usage_events` metrics) |
| `/admin/pilot` | Interview pipeline |
| `/admin/billing` | Stripe Pro checkout |
| `/admin/audit` | CSV audit export |
| `/admin/enterprise` | Custom templates, API keys, webhooks |
| `POST /api/v1/labels` | REST label generation |

## Production security

The app sends CSP and related browser headers, rate-limits APIs, rejects cross-origin cookie POSTs, and requires HTTPS webhook URLs that cannot target private hosts. Webhook receivers should verify `X-RackTag-Signature`.

Plans: **free** (500 labels/mo), **pilot** (10k, manual), **pro** (unlimited via Stripe), **enterprise** (API + webhooks).

Label templates are loaded from `/api/org/config` and enforced server-side via `/api/usage/check`.

Named print sheets can be saved on this device and opened later from the print sheet panel. Saving or opening a sheet does not change the current label tab or field selection.

### Stored events

| Event | When |
|-------|------|
| `app_open` | App loads |
| `tab_change` | User switches label type tab |
| `camera_start` | Camera opened (barcode or text mode) |
| `scan_barcode` | Barcode decoded or selected |
| `scan_text` | OCR word selected |
| `mic_start` | Microphone opened in Speak mode |
| `speech_result` | Spoken phrase captured and turned into a label payload |
| `download_png` | Label PNG downloaded |
| `add_to_sheet` | Label added to print sheet |
| `print_sheet` | Print sheet printed |
| `clear_sheet` | Print sheet cleared |

Each row includes a random session id, tab, optional label code, sheet count, user agent, and timestamp.

### Query example

```sql
SELECT created_at, event_type, tab, label_code, sheet_count
FROM usage_events
ORDER BY created_at DESC
LIMIT 100;
```
