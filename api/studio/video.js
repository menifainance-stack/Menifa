const { guard, gh, readJson, PLAN_DIR, BRANCH } = require("./_lib");
// Finished reel (content/reels/final/<date>.mp4 in the private repo), served in small ranges so phones can stream it.
const CHUNK = 3 * 1024 * 1024; // below Vercel's 4.5 MB response limit
const cache = new Map(); // date -> {url, at}: the signed GitHub link lives about 5 minutes
async function source(date) {
  const hit = cache.get(date);
  if (hit && Date.now() - hit.at < 60e3) return hit.url;
  const d = (await readJson(`${PLAN_DIR}/${date}.json`)).data;
  const p = [d.video_path, d.final_path].find(x => /^content\/reels\/(final|video)\/[\w.-]+\.mp4$/.test(x || ""));
  if (!p) return null;
  const r = await gh(`contents/${p}?ref=${encodeURIComponent(BRANCH)}`);
  if (!r.ok) return null;
  const url = (await r.json()).download_url;
  cache.set(date, { url, at: Date.now() });
  return url;
}
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const date = String((req.query && req.query.date) || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).end();
  let url;
  try { url = await source(date); } catch (e) { return res.status(404).end(); }
  if (!url) return res.status(404).end();
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
  let range;
  if (m && !m[1] && m[2]) range = `bytes=-${Math.min(+m[2], CHUNK)}`;
  else {
    const start = m && m[1] ? +m[1] : 0;
    const end = Math.min(m && m[2] ? +m[2] : Infinity, start + CHUNK - 1);
    range = `bytes=${start}-${end}`;
  }
  const r = await fetch(url, { headers: { Range: range } });
  if (r.status === 416) { res.setHeader("Content-Range", r.headers.get("content-range") || "bytes */*"); return res.status(416).end(); }
  if (r.status !== 206) { cache.delete(date); return res.status(502).end(); }
  const buf = Buffer.from(await r.arrayBuffer());
  res.setHeader("Content-Type", "video/mp4");
  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Content-Range", r.headers.get("content-range"));
  res.setHeader("Content-Length", buf.length);
  res.status(206).end(buf);
};
