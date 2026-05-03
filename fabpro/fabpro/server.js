/**
 * ╔══════════════════════════════════════════════════════════╗
 * ║              FabPro — Unified Server v2.0                ║
 * ║  Express backend + WhatsApp bot + Ad lead webhooks       ║
 * ║  Serves the React frontend from /client/build            ║
 * ╚══════════════════════════════════════════════════════════╝
 *
 *  Start (production):  npm start
 *  Start (dev):         npm run dev
 *
 *  Webhook URLs to register:
 *    WhatsApp (Twilio):  POST /webhook/whatsapp
 *    Facebook/Instagram: GET|POST /webhook/meta
 *    Google Ads:         POST /webhook/google
 *
 *  REST API (used by React frontend):
 *    GET    /api/jobs
 *    POST   /api/jobs
 *    PATCH  /api/jobs/:id
 *    DELETE /api/jobs/:id
 *    GET    /api/customers
 *    POST   /api/customers
 *    PATCH  /api/customers/:id
 *    DELETE /api/customers/:id
 *    GET    /api/inventory
 *    POST   /api/inventory
 *    PATCH  /api/inventory/:id
 *    DELETE /api/inventory/:id
 *    GET    /api/quotes
 *    POST   /api/quotes
 *    PATCH  /api/quotes/:id/status
 *    GET    /api/leads
 *    PATCH  /api/leads/:id/status
 *    GET    /api/stats
 */

require("dotenv").config();
const express  = require("express");
const cors     = require("cors");
const path     = require("path");
const crypto   = require("crypto");
const cron     = require("node-cron");
const axios    = require("axios");
const twilio   = require("twilio");

const app = express();

// ── Middleware ────────────────────────────────────────────────────────────────
// Raw body required for Meta HMAC verification — must come BEFORE json()
app.use("/webhook/meta", express.raw({ type: "*/*" }));

app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// ── Twilio client ─────────────────────────────────────────────────────────────
let twilioClient = null;
try {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }
} catch (e) { console.warn("Twilio not configured — WhatsApp disabled"); }

const FROM = `whatsapp:${process.env.TWILIO_WHATSAPP_NUMBER || "+14155238886"}`;
const TEAM_PHONES = (process.env.TEAM_PHONES || "").split(",").map(p => p.trim()).filter(Boolean);

async function sendWA(to, body) {
  if (!twilioClient) { console.log(`[WA stub] To: ${to}\n${body}\n`); return; }
  const toNum = to.startsWith("whatsapp:") ? to : `whatsapp:${to}`;
  return twilioClient.messages.create({ from: FROM, to: toNum, body });
}

// ═══════════════════════════════════════════════════════════════════════════════
// DATA STORE (In-memory — replace with a real DB like PostgreSQL for production)
// ═══════════════════════════════════════════════════════════════════════════════

const DB = {
  customers: [
    { id: 1, name: "Harmon Kitchens",    contact: "Jake Harmon",   email: "jake@harmonkitchens.com", phone: "555-201-4830", address: "42 Birchwood Ave, Austin TX",  notes: "Preferred vendor - net 30", jobs: 8,  total: 42800 },
    { id: 2, name: "Crestview Remodeling",contact: "Sandra Liu",   email: "sliu@crestview.com",       phone: "555-877-3310", address: "901 Mesa Dr, Denver CO",       notes: "Large commercial accounts",  jobs: 14, total: 91500 },
    { id: 3, name: "Moreno Home Design",  contact: "Carlos Moreno",email: "carlos@morenohd.com",      phone: "555-443-9021", address: "18 Palm St, Phoenix AZ",       notes: "",                           jobs: 3,  total: 16200 },
    { id: 4, name: "Platinum Builds",     contact: "Emily Park",   email: "emily@platinumbuilds.com", phone: "555-991-0034", address: "77 Summit Blvd, Seattle WA",   notes: "Luxury residential only",    jobs: 6,  total: 58900 },
  ],
  jobs: [
    { id: 101, customer: "Harmon Kitchens",     type: "Kitchen Island",   material: "Calacatta Marble",      sqft: 48,  status: "In Progress", dueDate: "2026-05-10", assignee: "Mike T.", quote: 4200,  paid: false, notes: "3cm thickness, ogee edge" },
    { id: 102, customer: "Crestview Remodeling",type: "Full Kitchen",     material: "Absolute Black Granite", sqft: 120, status: "Scheduled",   dueDate: "2026-05-14", assignee: "Dave R.", quote: 9800,  paid: false, notes: "Undermount sinks x2" },
    { id: 103, customer: "Platinum Builds",     type: "Bathroom Vanity",  material: "Carrara Marble",        sqft: 32,  status: "Completed",   dueDate: "2026-04-20", assignee: "Jen L.",  quote: 2950,  paid: true,  notes: "" },
    { id: 104, customer: "Moreno Home Design",  type: "Outdoor Kitchen",  material: "Quartzite",             sqft: 64,  status: "Quoted",      dueDate: "2026-05-28", assignee: "Mike T.", quote: 6100,  paid: false, notes: "Sealed for outdoor use" },
    { id: 105, customer: "Crestview Remodeling",type: "Office Lobby",     material: "White Macaubas",        sqft: 200, status: "In Progress", dueDate: "2026-06-01", assignee: "Dave R.", quote: 18500, paid: false, notes: "Complex cutouts for columns" },
    { id: 106, customer: "Harmon Kitchens",     type: "Butler's Pantry",  material: "Soapstone",             sqft: 28,  status: "Scheduled",   dueDate: "2026-05-19", assignee: "Jen L.",  quote: 2400,  paid: false, notes: "" },
  ],
  inventory: [
    { id: 1, name: "Calacatta Marble",      supplier: "Tuscany Imports",   slabs: 12, sqft: 840,  cost: 38, sellPrice: 85,  location: "Bay A-3", reorder: 5  },
    { id: 2, name: "Absolute Black Granite",supplier: "Stone World",        slabs: 28, sqft: 1960, cost: 18, sellPrice: 52,  location: "Bay B-1", reorder: 10 },
    { id: 3, name: "Carrara Marble",        supplier: "Tuscany Imports",   slabs: 7,  sqft: 490,  cost: 42, sellPrice: 90,  location: "Bay A-1", reorder: 8  },
    { id: 4, name: "Quartzite",             supplier: "Pacific Stone Co.", slabs: 15, sqft: 1050, cost: 28, sellPrice: 68,  location: "Bay C-2", reorder: 6  },
    { id: 5, name: "White Macaubas",        supplier: "Global Stone",      slabs: 3,  sqft: 210,  cost: 55, sellPrice: 120, location: "Bay A-5", reorder: 4  },
    { id: 6, name: "Soapstone",             supplier: "Pacific Stone Co.", slabs: 9,  sqft: 630,  cost: 32, sellPrice: 74,  location: "Bay D-1", reorder: 5  },
  ],
  quotes: [
    { id: "Q-2041", customer: "Crestview Remodeling", date: "2026-04-18", material: "Absolute Black Granite", sqft: 120, edgeProfile: "Eased",    sinks: 2, total: 9800, status: "Approved" },
    { id: "Q-2042", customer: "Moreno Home Design",   date: "2026-04-22", material: "Quartzite",             sqft: 64,  edgeProfile: "Bullnose",  sinks: 1, total: 6100, status: "Pending"  },
    { id: "Q-2043", customer: "Platinum Builds",      date: "2026-04-25", material: "Statuario Marble",      sqft: 55,  edgeProfile: "Ogee",      sinks: 1, total: 7200, status: "Draft"    },
  ],
  leads: [
    { id: "fb_001", source: "Facebook Ad",  name: "Rachel Torres",    phone: "+15553219870", email: "rachel.t@email.com",    interest: "Calacatta Marble",      campaign: "Spring Kitchen Promo",   receivedAt: new Date(Date.now() - 12  * 60000).toISOString(), status: "New"      },
    { id: "ig_002", source: "Instagram Ad", name: "Brian Nguyen",     phone: "+15558874321", email: "b.nguyen@gmail.com",    interest: "Quartzite",             campaign: "Luxury Countertops IG",  receivedAt: new Date(Date.now() - 45  * 60000).toISOString(), status: "Contacted"},
    { id: "gg_003", source: "Google Ads",   name: "Melissa Grant",    phone: "+15551239087", email: "mgrant@outlook.com",    interest: "Carrara Marble",        campaign: "Countertop Spring 2026", receivedAt: new Date(Date.now() - 2   * 3600000).toISOString(), status: "Quoted"   },
    { id: "fb_004", source: "Facebook Ad",  name: "Tom Weston",       phone: "+15556541230", email: "tom.w@email.com",       interest: "Absolute Black Granite",campaign: "Spring Kitchen Promo",   receivedAt: new Date(Date.now() - 5   * 3600000).toISOString(), status: "New"      },
    { id: "ig_005", source: "Instagram Ad", name: "Priya Sharma",     phone: "+15557893210", email: "priya.s@gmail.com",     interest: "White Macaubas",        campaign: "Luxury Countertops IG",  receivedAt: new Date(Date.now() - 8   * 3600000).toISOString(), status: "Won"      },
    { id: "gg_006", source: "Google Ads",   name: "David Kim",        phone: "+15554560987", email: "dkim@business.com",     interest: "Soapstone",             campaign: "Local Fabricator 2026",  receivedAt: new Date(Date.now() - 24  * 3600000).toISOString(), status: "Lost"     },
  ],
  nextId: 200,
  nextQuoteId: 2044,
  seenLeads: new Set(),
  waSessions: {},   // phone → { step, data }
};

// ═══════════════════════════════════════════════════════════════════════════════
// REST API — Jobs
// ═══════════════════════════════════════════════════════════════════════════════

app.get   ("/api/jobs",      (_req, res) => res.json(DB.jobs));
app.post  ("/api/jobs",      (req, res)  => {
  const job = { ...req.body, id: DB.nextId++, sqft: +req.body.sqft, quote: +req.body.quote, paid: false };
  DB.jobs.push(job);
  res.status(201).json(job);
});
app.patch ("/api/jobs/:id",  (req, res)  => {
  const idx = DB.jobs.findIndex(j => j.id === +req.params.id);
  if (idx < 0) return res.sendStatus(404);
  DB.jobs[idx] = { ...DB.jobs[idx], ...req.body, id: +req.params.id };
  res.json(DB.jobs[idx]);
});
app.delete("/api/jobs/:id",  (req, res)  => {
  DB.jobs = DB.jobs.filter(j => j.id !== +req.params.id);
  res.sendStatus(204);
});

// ── Customers ─────────────────────────────────────────────────────────────────
app.get   ("/api/customers",      (_req, res) => res.json(DB.customers));
app.post  ("/api/customers",      (req, res)  => {
  const c = { ...req.body, id: DB.nextId++, jobs: 0, total: 0 };
  DB.customers.push(c); res.status(201).json(c);
});
app.patch ("/api/customers/:id",  (req, res)  => {
  const idx = DB.customers.findIndex(c => c.id === +req.params.id);
  if (idx < 0) return res.sendStatus(404);
  DB.customers[idx] = { ...DB.customers[idx], ...req.body, id: +req.params.id };
  res.json(DB.customers[idx]);
});
app.delete("/api/customers/:id",  (req, res)  => {
  DB.customers = DB.customers.filter(c => c.id !== +req.params.id);
  res.sendStatus(204);
});

// ── Inventory ─────────────────────────────────────────────────────────────────
app.get   ("/api/inventory",      (_req, res) => res.json(DB.inventory));
app.post  ("/api/inventory",      (req, res)  => {
  const item = { ...req.body, id: DB.nextId++, slabs: +req.body.slabs, sqft: +req.body.sqft, cost: +req.body.cost, sellPrice: +req.body.sellPrice, reorder: +req.body.reorder };
  DB.inventory.push(item); res.status(201).json(item);
});
app.patch ("/api/inventory/:id",  (req, res)  => {
  const idx = DB.inventory.findIndex(i => i.id === +req.params.id);
  if (idx < 0) return res.sendStatus(404);
  DB.inventory[idx] = { ...DB.inventory[idx], ...req.body, id: +req.params.id, slabs: +req.body.slabs, sqft: +req.body.sqft, cost: +req.body.cost, sellPrice: +req.body.sellPrice, reorder: +req.body.reorder };
  res.json(DB.inventory[idx]);
});
app.delete("/api/inventory/:id",  (req, res)  => {
  DB.inventory = DB.inventory.filter(i => i.id !== +req.params.id);
  res.sendStatus(204);
});

// ── Quotes ────────────────────────────────────────────────────────────────────
app.get   ("/api/quotes",         (_req, res) => res.json(DB.quotes));
app.post  ("/api/quotes",         (req, res)  => {
  const q = { ...req.body, id: `Q-${DB.nextQuoteId++}`, date: new Date().toISOString().split("T")[0], sqft: +req.body.sqft, sinks: +req.body.sinks, total: +req.body.total };
  DB.quotes.push(q); res.status(201).json(q);
});
app.patch ("/api/quotes/:id/status", (req, res) => {
  const q = DB.quotes.find(q => q.id === req.params.id);
  if (!q) return res.sendStatus(404);
  q.status = req.body.status; res.json(q);
});

// ── Leads ─────────────────────────────────────────────────────────────────────
app.get   ("/api/leads",              (_req, res) => res.json(DB.leads));
app.patch ("/api/leads/:id/status",   (req, res)  => {
  const l = DB.leads.find(l => l.id === req.params.id);
  if (!l) return res.sendStatus(404);
  l.status = req.body.status; res.json(l);
});

// ── Stats (dashboard) ─────────────────────────────────────────────────────────
app.get("/api/stats", (_req, res) => {
  const today = new Date().toDateString();
  res.json({
    activeJobs:  DB.jobs.filter(j => j.status === "In Progress").length,
    scheduled:   DB.jobs.filter(j => j.status === "Scheduled").length,
    revenue:     DB.jobs.filter(j => j.paid).reduce((s, j) => s + j.quote, 0),
    pipeline:    DB.jobs.filter(j => !j.paid).reduce((s, j) => s + j.quote, 0),
    lowStock:    DB.inventory.filter(i => i.slabs <= i.reorder).length,
    leadsToday:  DB.leads.filter(l => new Date(l.receivedAt).toDateString() === today).length,
    leadsNew:    DB.leads.filter(l => l.status === "New").length,
    leadsWon:    DB.leads.filter(l => l.status === "Won").length,
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// LEAD PROCESSING (shared by Meta + Google webhooks)
// ═══════════════════════════════════════════════════════════════════════════════

function normalizePhone(raw) {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 10 ? "+" + digits : null;
}

function timestamp() {
  return new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

async function processLead(lead) {
  if (DB.seenLeads.has(lead.id)) return; // deduplicate
  DB.seenLeads.add(lead.id);
  DB.leads.unshift({ ...lead, receivedAt: new Date().toISOString(), status: "New" });
  console.log(`📥 Lead [${lead.source}]: ${lead.name} ${lead.phone}`);

  // Notify team
  const teamMsg =
    `🔔 *New ${lead.source} Lead!*\n\n` +
    `👤 ${lead.name}\n📞 ${lead.phone || "N/A"}\n✉️ ${lead.email || "N/A"}\n` +
    (lead.interest  ? `🪨 Interest: ${lead.interest}\n`  : "") +
    (lead.campaign  ? `📢 Campaign: ${lead.campaign}\n`  : "") +
    `🕐 ${timestamp()}\n\n⚡ Call or WhatsApp them now!`;
  for (const t of TEAM_PHONES) await sendWA(t, teamMsg).catch(console.error);

  // Auto-greet lead on WhatsApp
  const phone = normalizePhone(lead.phone);
  if (phone) {
    const first = (lead.name || "there").split(" ")[0];
    await sendWA(phone,
      `👋 Hi ${first}! This is *FabPro Countertops*.\n\n` +
      `Thanks for your interest from our ${lead.source} — we'd love to give you a free quote! 🏆\n\n` +
      `Reply *QUOTE* for an instant estimate or *CALL* and we'll ring you.\n\nReply *menu* to see all options. 😊`
    ).catch(console.error);
    DB.waSessions[phone] = { step: "cust_waiting", data: { name: lead.name, fromAd: true, adSource: lead.source } };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// FACEBOOK / INSTAGRAM LEAD ADS WEBHOOK
// ═══════════════════════════════════════════════════════════════════════════════

app.get("/webhook/meta", (req, res) => {
  const { "hub.mode": mode, "hub.verify_token": token, "hub.challenge": challenge } = req.query;
  if (mode === "subscribe" && token === process.env.META_VERIFY_TOKEN) {
    console.log("✅ Meta webhook verified");
    return res.status(200).send(challenge);
  }
  res.sendStatus(403);
});

app.post("/webhook/meta", async (req, res) => {
  // Verify Meta HMAC signature
  if (process.env.META_APP_SECRET) {
    const sig = req.headers["x-hub-signature-256"] || "";
    const expected = "sha256=" + crypto.createHmac("sha256", process.env.META_APP_SECRET).update(req.body).digest("hex");
    if (sig !== expected) { console.warn("Meta sig mismatch"); return res.sendStatus(403); }
  }
  res.sendStatus(200);

  let payload;
  try { payload = JSON.parse(req.body.toString()); } catch { return; }

  for (const entry of payload.entry || []) {
    for (const change of entry.changes || []) {
      if (change.field !== "leadgen") continue;
      const leadgenId = change.value?.leadgen_id;
      if (!leadgenId) continue;
      try {
        const { data } = await axios.get(`https://graph.facebook.com/v19.0/${leadgenId}`, {
          params: { access_token: process.env.META_PAGE_ACCESS_TOKEN }
        });
        const f = {};
        (data.field_data || []).forEach(fd => { f[fd.name] = fd.values?.[0] || ""; });
        await processLead({
          id: leadgenId,
          source: "Facebook/Instagram Ad",
          name:  f.full_name || `${f.first_name || ""} ${f.last_name || ""}`.trim() || "Unknown",
          email: f.email || "",
          phone: f.phone_number || f.phone || "",
          interest: f.interest || f.countertop_material || "",
          campaign: data.ad_name || data.form_name || "",
          rawFields: f,
        });
      } catch (err) { console.error("Meta Graph API error:", err.response?.data || err.message); }
    }
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// GOOGLE ADS LEAD FORM WEBHOOK
// ═══════════════════════════════════════════════════════════════════════════════

app.post("/webhook/google", async (req, res) => {
  if (process.env.GOOGLE_WEBHOOK_KEY && req.body?.google_key !== process.env.GOOGLE_WEBHOOK_KEY) {
    return res.sendStatus(403);
  }
  if (req.body?.is_test && process.env.NODE_ENV === "production") return res.sendStatus(200);
  res.sendStatus(200);

  const cols = {};
  (req.body?.user_column_data || []).forEach(c => { cols[c.column_id] = c.string_value || ""; });

  await processLead({
    id:       req.body?.lead_id || `google_${Date.now()}`,
    source:   "Google Ads",
    name:     cols.FULL_NAME || `${cols.FIRST_NAME || ""} ${cols.LAST_NAME || ""}`.trim() || "Unknown",
    email:    cols.EMAIL || cols.EMAIL_ADDRESS || "",
    phone:    cols.PHONE_NUMBER || cols.PHONE || "",
    interest: cols.WHAT_MATERIAL_ARE_YOU_INTERESTED_IN || "",
    campaign: cols.CAMPAIGN_NAME || `Campaign ${req.body?.campaign_id || ""}`,
    rawFields: cols,
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// WHATSAPP BOT (Twilio inbound messages)
// ═══════════════════════════════════════════════════════════════════════════════

const MATERIALS_LIST = ["Calacatta Marble","Absolute Black Granite","Carrara Marble","Quartzite","White Macaubas","Soapstone"];
const PRICES_MAP = { "Calacatta Marble":85,"Absolute Black Granite":52,"Carrara Marble":90,"Quartzite":68,"White Macaubas":120,"Soapstone":74 };

function getSession(phone) {
  if (!DB.waSessions[phone]) DB.waSessions[phone] = { step: "menu", data: {} };
  return DB.waSessions[phone];
}
function resetSession(phone) { DB.waSessions[phone] = { step: "menu", data: {} }; }
function isTeam(phone)       { return TEAM_PHONES.includes(phone); }

function buildQuote(data) {
  const matPrice = PRICES_MAP[data.material] || 75;
  const sqft = parseFloat(data.sqft) || 0;
  const sinkCost = (parseInt(data.sinks) || 0) * 150;
  const material = sqft * matPrice, fab = sqft * 15, install = sqft * 8;
  return { material, fab, install, sinkCost, total: material + fab + install + sinkCost, sqft, matPrice };
}

function mainMenu(team) {
  return team
    ? `🏭 *FabPro Team Portal*\n\n1️⃣ View jobs\n2️⃣ Update job status\n3️⃣ Send quote to customer\n4️⃣ Set reminder\n5️⃣ Today's leads\n\nReply with a number.`
    : `👋 *Welcome to FabPro Countertops!*\n\n1️⃣ Get a quote\n2️⃣ Check job status\n3️⃣ Book a template appointment\n4️⃣ Contact us\n\nReply with a number.`;
}

async function handleCustomer(phone, msg, session) {
  const { step, data } = session;

  // Quote flow
  if ((step === "menu" || step === "cust_waiting") && (msg === "1" || msg === "quote")) {
    if (data.name) { session.step = "quote_material"; return sendWA(phone, `Great ${data.name.split(" ")[0]}! 🪨\n\n${MATERIALS_LIST.map((m,i) => `${i+1}. ${m}`).join("\n")}\n\nReply with a number.`); }
    session.step = "quote_name"; return sendWA(phone, `📋 *Get a Quote*\n\nWhat's your name?`);
  }
  if (step === "quote_name")     { data.name = msg; session.step = "quote_material"; return sendWA(phone, `Hi ${msg.split(" ")[0]}! 🪨\n\n${MATERIALS_LIST.map((m,i) => `${i+1}. ${m}`).join("\n")}\n\nReply with a number.`); }
  if (step === "quote_material") { const idx = parseInt(msg)-1; if (idx<0||idx>=MATERIALS_LIST.length) return sendWA(phone,"Reply with a number from the list."); data.material=MATERIALS_LIST[idx]; session.step="quote_sqft"; return sendWA(phone,`Great choice! ✨\n\nApprox square feet? _(e.g. 45)_`); }
  if (step === "quote_sqft")     { if (isNaN(+msg)) return sendWA(phone,"Please enter a number."); data.sqft=msg; session.step="quote_sinks"; return sendWA(phone,`How many sink cutouts? _(0 if none)_`); }
  if (step === "quote_sinks") {
    if (isNaN(parseInt(msg))) return sendWA(phone,"Please enter a number.");
    data.sinks = msg;
    const q = buildQuote(data);
    session.step = "quote_confirm";
    return sendWA(phone,
      `📊 *Your Estimate*\n\nMaterial: ${data.material}\nSq Ft: ${q.sqft} | Sinks: ${data.sinks}\n\n` +
      `━━━━━━━━━━━━━━\nMaterial:     $${q.material.toFixed(0)}\nFabrication:  $${q.fab.toFixed(0)}\nInstallation: $${q.install.toFixed(0)}\n` +
      (q.sinkCost>0?`Sinks:        $${q.sinkCost.toFixed(0)}\n`:"")+
      `━━━━━━━━━━━━━━\n*Total Est: $${q.total.toFixed(0)}*\n\n1️⃣ Yes, contact me\n2️⃣ No thanks`);
  }
  if (step === "quote_confirm") {
    if (msg==="1") {
      for (const t of TEAM_PHONES) await sendWA(t,`🔔 *Quote Confirmed (WhatsApp)*\n\nName: ${data.name}\nPhone: ${phone}\nMaterial: ${data.material}\nSq Ft: ${data.sqft}\nEst: $${buildQuote(data).total.toFixed(0)}`+(data.fromAd?`\n📢 From: ${data.adSource}`:"")+``).catch(console.error);
      resetSession(phone); return sendWA(phone,`✅ Our team will reach out shortly. Thank you! 🙏`);
    }
    resetSession(phone); return sendWA(phone,`No problem! Reply *menu* anytime. 😊`);
  }

  // Status check
  if ((step==="menu"||step==="cust_waiting") && msg==="2") {
    const jobs = DB.jobs.filter(j => DB.customers.find(c=>c.name===j.customer)?.phone?.replace(/\D/g,"")===phone.replace(/\D/g,""));
    if (!jobs.length) { resetSession(phone); return sendWA(phone,`No jobs linked to your number.\n\nCall 555-FAB-PRO or reply *menu*.`); }
    resetSession(phone);
    return sendWA(phone, `📋 *Your Jobs*\n\n`+jobs.map(j=>`🔨 *#${j.id}* ${j.type}\n   Status: ${j.status}\n   Due: ${j.dueDate}`).join("\n\n"));
  }

  // Booking
  if ((step==="menu"||step==="cust_waiting") && msg==="3") {
    session.step = data.name ? "book_address" : "book_name";
    return sendWA(phone, data.name ? `What's the *job address*?` : `📅 *Book a Templating Appointment*\n\nWhat's your name?`);
  }
  if (step==="book_name")    { data.name=msg; session.step="book_address"; return sendWA(phone,`What's the *job address*?`); }
  if (step==="book_address") { data.address=msg; session.step="book_date"; return sendWA(phone,`Preferred date? _(e.g. May 15)_`); }
  if (step==="book_date")    { data.date=msg; session.step="book_time"; return sendWA(phone,`Time preference?\n1️⃣ Morning (8am–12pm)\n2️⃣ Afternoon (12pm–4pm)\n3️⃣ Late (4pm–6pm)`); }
  if (step==="book_time") {
    data.time = {"1":"Morning","2":"Afternoon","3":"Late afternoon"}[msg]||msg;
    for (const t of TEAM_PHONES) await sendWA(t,`📅 *Appointment Request*\n\nName: ${data.name}\nPhone: ${phone}\nAddress: ${data.address}\nDate: ${data.date}\nTime: ${data.time}`+(data.fromAd?`\n📢 From: ${data.adSource}`:"")+``).catch(console.error);
    resetSession(phone); return sendWA(phone,`✅ Appointment requested!\n\nDate: ${data.date}\nTime: ${data.time}\n\nWe'll confirm shortly! 🙏`);
  }

  if (msg==="4"||(step==="menu"&&msg==="4")) { resetSession(phone); return sendWA(phone,`📞 Call *555-FAB-PRO*\n✉️ Email *hello@fabpro.com*\n\nMon–Fri 8am–5pm`); }

  return sendWA(phone, mainMenu(false));
}

async function handleTeam(phone, msg, session) {
  const { step, data } = session;

  if (step==="menu"&&msg==="1") { resetSession(phone); return sendWA(phone,`📋 *Jobs*\n\n`+DB.jobs.map(j=>`#${j.id} ${j.type} — ${j.status} — ${j.dueDate}`).join("\n")); }

  if (step==="menu"&&msg==="2") { session.step="t_update_id"; return sendWA(phone,`Job to update:\n\n`+DB.jobs.map(j=>`${j.id}: ${j.type} (${j.status})`).join("\n")+`\n\nReply with job ID.`); }
  if (step==="t_update_id") { const job=DB.jobs.find(j=>j.id===+msg); if(!job) return sendWA(phone,"Invalid ID."); data.jobId=job.id; session.step="t_update_status"; return sendWA(phone,`Job #${job.id}: ${job.type}\nCurrent: *${job.status}*\n\n1️⃣ Quoted\n2️⃣ Scheduled\n3️⃣ In Progress\n4️⃣ Completed\n5️⃣ Cancelled`); }
  if (step==="t_update_status") { const s={"1":"Quoted","2":"Scheduled","3":"In Progress","4":"Completed","5":"Cancelled"}[msg]; if(!s) return sendWA(phone,"Reply 1–5."); const j=DB.jobs.find(j=>j.id===data.jobId); j.status=s; resetSession(phone); return sendWA(phone,`✅ Job #${data.jobId} → *${s}*`); }

  if (step==="menu"&&msg==="3") { session.step="t_q_phone"; return sendWA(phone,`📤 Customer's WhatsApp number?`); }
  if (step==="t_q_phone") { data.custPhone=msg; session.step="t_q_amount"; return sendWA(phone,`Quote amount ($)?`); }
  if (step==="t_q_amount") { data.amount=msg; session.step="t_q_desc"; return sendWA(phone,`Job description?`); }
  if (step==="t_q_desc") {
    await sendWA(data.custPhone,`📋 *Quote from FabPro Countertops*\n\n${msg}\n\n━━━━━━━━━━━━━━\n*Total: $${parseFloat(data.amount).toLocaleString()}*\n━━━━━━━━━━━━━━\n\nReply *YES* to approve or *NO* to decline. Thank you! 🏆`).catch(console.error);
    resetSession(phone); return sendWA(phone,`✅ Quote sent to ${data.custPhone}`);
  }

  if (step==="menu"&&msg==="4") { session.step="t_r_phone"; return sendWA(phone,`⏰ Customer number for reminder?`); }
  if (step==="t_r_phone") { data.rPhone=msg; session.step="t_r_msg"; return sendWA(phone,`Reminder message?`); }
  if (step==="t_r_msg")   { data.rMsg=msg;   session.step="t_r_when"; return sendWA(phone,`When?\n1️⃣ 1 hour\n2️⃣ Tomorrow\n3️⃣ 2 days`); }
  if (step==="t_r_when")  { setTimeout(()=>sendWA(data.rPhone,`⏰ *Reminder from FabPro*\n\n${data.rMsg}`).catch(console.error),{"1":60,"2":1440,"3":2880}[msg]*60000||3600000); resetSession(phone); return sendWA(phone,`✅ Reminder scheduled!`); }

  if (step==="menu"&&msg==="5") {
    const today = new Date().toDateString();
    const tl = DB.leads.filter(l=>new Date(l.receivedAt).toDateString()===today);
    resetSession(phone);
    return sendWA(phone, tl.length ? `📊 *Today's Leads (${tl.length})*\n\n`+tl.slice(0,10).map((l,i)=>`${i+1}. *${l.name}* — ${l.phone||"no phone"}\n   📢 ${l.source} | ${l.status}`).join("\n\n") : `No new leads today yet.`);
  }

  return sendWA(phone, mainMenu(true));
}

app.post("/webhook/whatsapp", async (req, res) => {
  res.sendStatus(200);
  const phone = (req.body.From || "").replace("whatsapp:", "");
  const msg   = (req.body.Body || "").trim().toLowerCase();
  if (!phone) return;

  const session = getSession(phone);
  const team    = isTeam(phone);

  try {
    if (["menu","home","restart","hi","hello","hey","start"].includes(msg)) {
      resetSession(phone); return await sendWA(phone, mainMenu(team));
    }
    if (msg === "call") return sendWA(phone, `📞 *555-FAB-PRO* — Mon–Fri 8am–5pm`);

    if (team) return handleTeam(phone, msg, session);

    // customer
    if (session.step.startsWith("quote_") || (msg==="1"||msg==="quote")) return handleCustomer(phone, msg, session);
    if (session.step.startsWith("book_")  || msg==="3") return handleCustomer(phone, msg, session);
    if (msg==="2"||msg==="4") return handleCustomer(phone, msg, session);
    if (session.step === "cust_waiting") return handleCustomer(phone, msg, session);

    return sendWA(phone, mainMenu(false));
  } catch (err) {
    console.error("WA error:", err.message);
    sendWA(phone, "Something went wrong. Reply *menu* to restart.").catch(()=>{});
  }
});

// ═══════════════════════════════════════════════════════════════════════════════
// SCHEDULED JOBS
// ═══════════════════════════════════════════════════════════════════════════════

// 7am — jobs due today
cron.schedule("0 7 * * *", async () => {
  const today = new Date().toISOString().split("T")[0];
  const due = DB.jobs.filter(j => j.dueDate === today);
  if (!due.length) return;
  const msg = `🔔 *Jobs Due Today*\n\n`+due.map(j=>`• #${j.id} ${j.type} — ${j.customer} (${j.assignee})`).join("\n");
  for (const t of TEAM_PHONES) await sendWA(t, msg).catch(console.error);
});

// 9am — customer reminders (2 days before)
cron.schedule("0 9 * * *", async () => {
  const d = new Date(); d.setDate(d.getDate()+2);
  const s = d.toISOString().split("T")[0];
  for (const j of DB.jobs.filter(j => j.dueDate === s)) {
    const cust = DB.customers.find(c=>c.name===j.customer);
    if (!cust?.phone) continue;
    const ph = normalizePhone(cust.phone);
    if (ph) await sendWA(ph, `👋 Hi ${cust.contact.split(" ")[0]}! FabPro here.\n\nYour *${j.type}* is scheduled for *${j.dueDate}*. 🗓️\nReply *menu* for options!`).catch(console.error);
  }
});

// 6pm — daily lead summary
cron.schedule("0 18 * * *", async () => {
  const today = new Date().toDateString();
  const tl = DB.leads.filter(l => new Date(l.receivedAt).toDateString() === today);
  if (!tl.length) return;
  const bySource = {};
  tl.forEach(l => { bySource[l.source] = (bySource[l.source]||0)+1; });
  const msg = `📊 *Daily Lead Summary*\n\nTotal: *${tl.length}*\n\n`+Object.entries(bySource).map(([s,n])=>`• ${s}: ${n}`).join("\n");
  for (const t of TEAM_PHONES) await sendWA(t, msg).catch(console.error);
});

// ═══════════════════════════════════════════════════════════════════════════════
// SERVE REACT FRONTEND (production build)
// ═══════════════════════════════════════════════════════════════════════════════

const CLIENT_BUILD = path.join(__dirname, "client", "build");
const fs = require("fs");

if (fs.existsSync(CLIENT_BUILD)) {
  app.use(express.static(CLIENT_BUILD));
  // All non-API, non-webhook routes serve the React app
  app.get(/^(?!\/api|\/webhook).*/, (_req, res) => {
    res.sendFile(path.join(CLIENT_BUILD, "index.html"));
  });
  console.log("📦 Serving React build from /client/build");
} else {
  app.get("/", (_req, res) => res.json({ status: "FabPro API running", note: "Run `npm run build` to serve the React frontend." }));
  console.log("⚠️  No client/build found — API-only mode. Run: npm run build");
}

// ═══════════════════════════════════════════════════════════════════════════════
// START
// ═══════════════════════════════════════════════════════════════════════════════

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║         FabPro v2.0 — Unified Server         ║
╠══════════════════════════════════════════════╣
║  App:        http://localhost:${PORT}            ║
║  API:        http://localhost:${PORT}/api        ║
║  WA Bot:     POST /webhook/whatsapp          ║
║  Meta Ads:   GET|POST /webhook/meta          ║
║  Google Ads: POST /webhook/google            ║
╚══════════════════════════════════════════════╝
  `);
});
