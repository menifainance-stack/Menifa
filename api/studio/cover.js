const { guard, gh, readJson, PLAN_DIR, BRANCH } = require("./_lib");
// Grid cover preview for a planned reel (content/reels/covers/<date>.jpg in the private repo).
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const date = String((req.query && req.query.date) || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).end();
  let d;
  try { d = (await readJson(`${PLAN_DIR}/${date}.json`)).data; } catch (e) { return res.status(404).end(); }
  const p = d.cover_path || `content/reels/covers/${date}.jpg`;
  if (!/^content\/reels\/covers\/[\w.-]+\.(jpg|jpeg|png)$/.test(p)) return res.status(404).end();
  const r = await gh(`contents/${p}?ref=${encodeURIComponent(BRANCH)}`, { headers: { Accept: "application/vnd.github.raw" } });
  if (!r.ok) return res.status(404).end();
  res.setHeader("Content-Type", p.endsWith(".png") ? "image/png" : "image/jpeg");
  res.setHeader("Cache-Control", "private, max-age=600");
  res.status(200).end(Buffer.from(await r.arrayBuffer()));
};
