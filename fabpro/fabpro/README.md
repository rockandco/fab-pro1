# FabPro v2.0 — Unified Countertop Management System

One codebase. One server. Everything connected.

```
fabpro/
├── server.js          ← Express backend (bot + webhooks + REST API)
├── package.json       ← Root — install & run commands
├── .env.example       ← Copy to .env and fill in credentials
└── client/
    ├── package.json   ← React frontend
    ├── public/
    │   └── index.html
    └── src/
        ├── index.js
        └── App.jsx    ← Full FabPro React app
```

---

## Quick Start

### 1. Install everything
```bash
npm run install:all
```

### 2. Set up environment
```bash
cp .env.example .env
# Edit .env with your Twilio, Meta, and Google credentials
```

### 3. Build the React frontend
```bash
npm run build
```

### 4. Start the server
```bash
npm start
# → App:  http://localhost:3001
# → API:  http://localhost:3001/api
```

### Development mode (hot reload on both)
```bash
npm run dev
# React runs on :3000, Express on :3001, proxy connects them
```

---

## Webhook URLs (register these externally)

| Platform | Method | URL |
|---|---|---|
| Twilio (WhatsApp) | POST | `https://yourdomain.com/webhook/whatsapp` |
| Facebook/Instagram | GET + POST | `https://yourdomain.com/webhook/meta` |
| Google Ads | POST | `https://yourdomain.com/webhook/google` |

---

## REST API

| Method | Path | Description |
|---|---|---|
| GET | `/api/jobs` | List all jobs |
| POST | `/api/jobs` | Create job |
| PATCH | `/api/jobs/:id` | Update job |
| DELETE | `/api/jobs/:id` | Delete job |
| GET | `/api/customers` | List customers |
| POST | `/api/customers` | Create customer |
| PATCH | `/api/customers/:id` | Update customer |
| DELETE | `/api/customers/:id` | Delete customer |
| GET | `/api/inventory` | List inventory |
| POST | `/api/inventory` | Add material |
| PATCH | `/api/inventory/:id` | Update material |
| DELETE | `/api/inventory/:id` | Delete material |
| GET | `/api/quotes` | List quotes |
| POST | `/api/quotes` | Create quote |
| PATCH | `/api/quotes/:id/status` | Update quote status |
| GET | `/api/leads` | List ad leads |
| PATCH | `/api/leads/:id/status` | Update lead status |
| GET | `/api/stats` | Dashboard stats |

---

## What it does

### React Frontend (FabPro Web App)
- **Dashboard** — Live stats, inventory alerts, recent jobs
- **Ad Leads** — Real-time leads from Facebook, Instagram & Google Ads
- **Jobs** — Full job management with search, filter, CRUD
- **Calendar** — Monthly schedule view
- **CounterDraw** — Draw countertop pieces, set edges/splashes/cutouts, live quote
- **Quotes** — Build and track quotes with live cost breakdown
- **Customers** — CRM with contact info and job history
- **Inventory** — Slab tracking with margin & low-stock alerts

### Express Backend
- **WhatsApp Bot** (Twilio) — Customer quotes, job status, booking; team job updates, lead alerts
- **Meta Webhook** — Receives Facebook & Instagram Lead Ads in real-time
- **Google Ads Webhook** — Receives Google lead form submissions
- **Auto-outreach** — Every new ad lead gets an instant WhatsApp greeting
- **Scheduled jobs** — Daily job alerts, customer reminders, lead summaries
- **REST API** — All frontend data operations

---

## Deploy to production (Railway.app — free)

1. Push this folder to a GitHub repo
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Set environment variables in Railway's Variables tab
4. Railway provides a permanent HTTPS URL — use it for all webhooks
5. Run `npm run build` in the Railway build command

---

## Environment Variables

```env
PORT=3001
NODE_ENV=production

TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=your_token
TWILIO_WHATSAPP_NUMBER=+14155238886
TEAM_PHONES=+15551234567,+15559876543

META_VERIFY_TOKEN=fabpro_meta_verify_2026
META_APP_SECRET=your_meta_app_secret
META_PAGE_ACCESS_TOKEN=your_page_access_token

GOOGLE_WEBHOOK_KEY=fabpro_google_key_2026
```
