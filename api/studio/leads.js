const { guard, readJson, writeJson, body } = require("./_lib");
// Call-back reminders in Tamir's Google Calendar. The calendar is reached through a small Google Apps Script
// that runs as Tamir: its address is pasted once on the page and kept in the private repo, its key is LEADS_KEY.
const FILE = "content/studio/leads-bridge.json";
const URL_OK = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]{20,200}\/exec$/;
const OPS = ["list", "get", "update", "create"];
let cached = "";

async function bridgeUrl() {
  if (cached) return cached;
  try { cached = String((await readJson(FILE)).data.url || ""); }
  catch (e) { if (!/: 404$/.test(e.message)) throw e; }
  return cached;
}
async function ask(url, op, input) {
  const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ key: process.env.LEADS_KEY, op, input }), signal: AbortSignal.timeout(25000) });
  // Google answers a missing permission or a wrong address with an HTML page.
  const t = await r.text();
  try { return JSON.parse(t); } catch (e) { return { error: "bridge" }; }
}
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  if (!process.env.LEADS_KEY) return res.status(500).json({ error: "setup" });
  const b = body(req);
  try {
    if (b.op === "connect") {
      const url = String(b.url || "").trim();
      if (!URL_OK.test(url)) return res.status(400).json({ error: "url" });
      const test = await ask(url, "ping", {});
      if (!test.ok) return res.status(400).json({ error: test.error || "bridge" });
      let sha;
      try { sha = (await readJson(FILE)).sha; } catch (e) { if (!/: 404$/.test(e.message)) throw e; }
      const w = await writeJson(FILE, { url }, sha, "studio: connect calendar");
      if (!w.ok) return res.status(502).json({ error: "write" });
      cached = url;
      return res.status(200).json({ ok: true });
    }
    if (!OPS.includes(b.op)) return res.status(400).json({ error: "op" });
    const url = await bridgeUrl();
    if (!url) return res.status(409).json({ error: "connect" });
    const out = await ask(url, b.op, b.input || {});
    if (out.error) { if (out.error === "bridge" || out.error === "key") cached = ""; return res.status(502).json({ error: out.error }); }
    res.status(200).json(out);
  } catch (e) {
    console.error("leads", e && e.message);
    res.status(502).json({ error: "bridge" });
  }
};
