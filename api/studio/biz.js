const { guard, gh, readJson, writeJson, body, today, addDays, slotFor, PLAN_DIR, BRANCH } = require("./_lib");
// Leads, revenue goal, ads, hooks and script ideas. Data: content/studio/*.json in the private repo.
const LEADS = "content/studio/leads.json", METRICS = "content/studio/metrics.json", IDEAS = "content/studio/ideas.json";
const now = () => new Date().toISOString();
const STAGES = ["new", "call", "file", "signed", "lost"];
const ONE_OF = { goal: ["refi", "complex", "buy"], size: ["a", "b", "c", "d"], income: ["a", "b", "c", "d"], reply: ["fast", "slow", "none"], source: ["meta", "site", "google", "referral", "other"] };
const text = (v, n) => String(v ?? "").trim().slice(0, n);
const when = v => { const t = Date.parse(v); return Number.isFinite(t) && t <= Date.now() + 6e4 ? new Date(t).toISOString() : null; };

function applyPatch(lead, p) {
  for (const k in ONE_OF) if (k in p) { if (p[k] === null) delete lead[k]; else if (ONE_OF[k].includes(p[k])) lead[k] = p[k]; else return k; }
  for (const [k, n] of [["name", 60], ["note", 300], ["referred_by", 60], ["ad_id", 30]]) if (k in p) lead[k] = text(p[k], n);
  if ("ad_id" in p) lead.ad_inferred = false;
  if ("called_at" in p) { if (p.called_at === null) delete lead.called_at; else { const t = when(p.called_at); if (!t || t < lead.at) return "called_at"; lead.called_at = t; delete lead.called_unknown; } }
  if (p.called_unknown === true) { lead.called_unknown = true; delete lead.called_at; }
  if ("referral_asked" in p) { if (p.referral_asked) lead.referral_asked_at = now(); else delete lead.referral_asked_at; }
  if ("stage" in p) {
    if (!STAGES.includes(p.stage)) return "stage";
    // Moving back clears the later stamps, so a wrong tap never stays in the funnel.
    const i = STAGES.indexOf(p.stage);
    if (p.stage !== "lost") { STAGES.slice(i + 1).forEach(s => delete lead[s + "_at"]); if (p.stage !== "new" && !lead[p.stage + "_at"]) lead[p.stage + "_at"] = now(); }
    else lead.lost_at = now();
    lead.stage = p.stage;
    if (p.stage !== "signed") { delete lead.revenue; delete lead.referral_asked_at; }
  }
  if ("signed_at" in p && lead.stage === "signed") { const t = when(p.signed_at); if (!t) return "signed_at"; lead.signed_at = t; }
  if ("revenue" in p) { const n = Number(p.revenue); if (lead.stage !== "signed" || !(n > 0 && n <= 500000)) return "revenue"; lead.revenue = Math.round(n); }
  if (lead.stage === "signed" && !lead.revenue) return "revenue";
  return null;
}
// Read, change, write; another commit can land in between, so read again and retry.
async function change(path, fn, message) {
  for (let i = 0; i < 4; i++) {
    const cur = await readJson(path), bad = fn(cur.data);
    if (bad) return { status: 400, error: bad };
    const w = await writeJson(path, cur.data, cur.sha, message);
    if (w.ok) return { status: 200, data: cur.data };
    if (w.status !== 409 && w.status !== 422) return { status: 502, error: "write " + w.status };
  }
  return { status: 409, error: "busy" };
}
async function planDates() {
  const r = await gh(`contents/${PLAN_DIR}?ref=${encodeURIComponent(BRANCH)}`);
  if (!r.ok) throw new Error("list " + r.status);
  return (await r.json()).map(f => f.name).filter(n => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).map(n => n.slice(0, 10));
}
// Days a new script can go to: every reel that is not produced yet, and the next free days.
async function openDays() {
  const t = today(), taken = await planDates();
  const docs = await Promise.all(taken.filter(d => d > t).map(d => readJson(`${PLAN_DIR}/${d}.json`).then(x => x.data)));
  const days = docs.filter(d => ["pending", "approved"].includes(d.status)).map(d => ({ date: d.date, status: d.status, topic: d.hook || d.topic || "" }));
  for (let i = 1, n = 0; i <= 60 && n < 3; i++) { const d = addDays(t, i); if (!taken.includes(d)) { days.push({ date: d, status: "free", topic: "" }); n++; } }
  return days.sort((a, b) => a.date.localeCompare(b.date));
}
async function ideaToScript(b, res) {
  const date = String(b.date || "");
  const day = (await openDays()).find(d => d.date === date);
  if (!day) return res.status(409).json({ error: "taken" });
  let idea;
  if (b.own) {
    idea = { kind: "question", title: text(b.own, 200), source: "נושא של תמיר" };
  } else if (b.id) {
    idea = (await readJson(IDEAS)).data.ideas.find(x => x.id === b.id);
  } else if (b.hook_url) {
    const r = (await readJson(METRICS)).data.reels.find(x => x.url === b.hook_url);
    idea = r && { kind: "hook", title: r.hook, url: r.url, source: "הריל שלנו מ־" + r.date, date: r.date };
  }
  if (!idea || !idea.title) return res.status(404).json({ error: "idea" });
  const lead = { news: "תסריט לפי הכתבה", question: "תסריט שעונה על השאלה", hook: "תסריט חדש במבנה הפתיח שעבד לנו" }[idea.kind];
  const set = { status: "rejected", decided_at: now(), note: `${lead}: ${idea.title}${idea.url ? " · " + idea.url : ""}`.slice(0, 2000),
    idea: { kind: idea.kind, title: idea.title, url: idea.url || "", source: idea.source || "", date: idea.date || "" } };
  const path = `${PLAN_DIR}/${date}.json`;
  let w;
  if (day.status === "free") {
    w = await writeJson(path, { date, slot: slotFor(date), topic: idea.title, hook: "", script: "", ...set }, undefined, `studio: idea to script ${date}`);
  } else {
    const cur = await readJson(path);
    if (cur.data.status !== day.status) return res.status(409).json({ error: "taken" });
    w = await writeJson(path, { ...cur.data, ...set }, cur.sha, `studio: idea to script ${date}`);
  }
  if (!w.ok) return res.status(w.status === 409 || w.status === 422 ? 409 : 502).json({ error: "taken" });
  if (b.id && !b.own) await change(IDEAS, d => { const x = d.ideas.find(i => i.id === b.id); if (x) { x.used_at = now(); x.used_for = date; } }, `studio: idea used ${date}`);
  return res.status(200).json({ ok: true });
}
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  try {
    if (req.method !== "POST") {
      const [l, m, i, days] = await Promise.all([readJson(LEADS), readJson(METRICS), readJson(IDEAS), openDays()]);
      return res.status(200).json({ leads: l.data.leads, metrics: m.data, ideas: i.data.ideas, days });
    }
    const b = body(req);
    if (b.action === "script") return await ideaToScript(b, res);
    let out;
    if (b.action === "lead") {
      out = await change(LEADS, d => { const x = d.leads.find(l => l.id === b.id); return x ? applyPatch(x, b.patch || {}) : "id"; }, "studio: lead update");
    } else if (b.action === "add") {
      const p = b.patch || {}, name = text(p.name, 60), at = when(p.at || now());
      if (!name || !at) return res.status(400).json({ error: "name" });
      const lead = { id: "m-" + Date.now().toString(36), at, name, source: "other", stage: "new", manual: true };
      out = await change(LEADS, d => { const x = { ...lead }; const bad = applyPatch(x, p); if (!bad) d.leads.push(x); return bad; }, "studio: lead added");
    } else return res.status(400).json({ error: "action" });
    return res.status(out.status).json(out.data ? { ok: true, leads: out.data.leads } : { error: out.error });
  } catch (e) { res.status(502).json({ error: String(e.message || e) }); }
};
