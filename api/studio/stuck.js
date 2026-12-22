const { guard, gh, readJson, writeJson, body, today, slotFor, addDays, PLAN_DIR, BRANCH } = require("./_lib");
// Reels Tamir approved whose day passed without being scheduled. GET lists them, POST moves one to a free day or drops it.
const isStuck = d => d.status === "approved" && !d.metricool;
async function dates() {
  const r = await gh(`contents/${PLAN_DIR}?ref=${encodeURIComponent(BRANCH)}`);
  if (!r.ok) throw new Error("list " + r.status);
  return (await r.json()).map(f => f.name).filter(n => /^\d{4}-\d{2}-\d{2}\.json$/.test(n)).map(n => n.slice(0, 10));
}
function freeDays(taken) {
  const out = [];
  for (let i = 1; i <= 60 && out.length < 5; i++) { const d = addDays(today(), i); if (!taken.includes(d)) out.push(d); }
  return out;
}
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  try {
    const all = await dates(), t = today();
    if (req.method !== "POST") {
      const past = all.filter(d => d < t && d >= addDays(t, -30));
      const docs = await Promise.all(past.map(d => readJson(`${PLAN_DIR}/${d}.json`).then(x => x.data)));
      return res.status(200).json({
        stuck: docs.filter(isStuck).map(d => ({ date: d.date, topic: d.topic, hook: d.hook, produced: !!(d.video_url || d.video_path || d.final_path) })),
        free: freeDays(all),
      });
    }
    const b = body(req), from = String(b.date || ""), to = String(b.to || "");
    if (!all.includes(from) || from >= t) return res.status(400).json({ error: "date" });
    const src = await readJson(`${PLAN_DIR}/${from}.json`);
    if (!isStuck(src.data)) return res.status(409).json({ error: "state" });
    const at = new Date().toISOString();
    if (b.action === "move") {
      if (!freeDays(all).includes(to)) return res.status(409).json({ error: "taken" });
      const d = { ...src.data };
      // The old take and video use the previous voice: record again and send back for approval.
      for (const k of ["audio_path", "audio_rev", "voice", "video_url", "video_path", "final_path", "prerendered", "cover_path", "cover_spec", "cover_rev", "metricool", "pron_qa", "duration_s", "data_verified_at", "fixed_at"]) delete d[k];
      Object.assign(d, { date: to, slot: slotFor(to), layout: "anim3d", voice: "הקול הקבוע מ־22.12.2026 (scripts/voice/voice_profile.json)", moved_from: from, status: "changes", fix_stage: "received",
        fix_content: "", fix_pron: "", fix_error: "", fix_note: "", script_new: "", pron_map: [], fix_sent_at: at, note: "", decided_at: at,
        history: [...(d.history || []), { at, moved_from: from, by: "בחירת יום חדש בדשבורד" }] });
      const w = await writeJson(`${PLAN_DIR}/${to}.json`, d, undefined, `studio: move ${from} to ${to}`);
      if (!w.ok) return res.status(w.status === 422 || w.status === 409 ? 409 : 502).json({ error: "taken" });
    } else if (b.action !== "drop") return res.status(400).json({ error: "action" });
    const mark = b.action === "move"
      ? { status: "skipped", moved_to: to, note: `הועבר ל־${to} מהדשבורד` }
      : { status: "skipped", dropped_at: at, note: "תמיר בחר בדשבורד לא להעלות" };
    // Another commit can land on the branch in between: read again and retry, so a moved reel never stays in the list.
    let cur = src, w;
    for (let i = 0; i < 3; i++) {
      w = await writeJson(`${PLAN_DIR}/${from}.json`, { ...cur.data, ...mark }, cur.sha, `studio: ${b.action} ${from}`);
      if (w.ok) return res.status(200).json({ ok: true });
      if (w.status !== 409 && w.status !== 422) break;
      cur = await readJson(`${PLAN_DIR}/${from}.json`);
    }
    res.status(502).json({ error: "write " + w.status });
  } catch (e) { res.status(502).json({ error: String(e.message || e) }); }
};
