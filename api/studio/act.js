const { guard, readJson, writeJson, body, canStop, PLAN_DIR } = require("./_lib");
const now = () => new Date().toISOString();
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const b = body(req);
  const date = String(b.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: "date" });
  const path = `${PLAN_DIR}/${date}.json`;
  for (let attempt = 0; attempt < 3; attempt++) {
    let cur;
    try { cur = await readJson(path); } catch (e) { return res.status(404).json({ error: "not found" }); }
    const d = cur.data;
    const stopping = b.action === "stop" || b.action === "unstop";
    if (!stopping && ["queued", "published", "producing", "stopped"].includes(d.status)) return res.status(409).json({ error: "locked", doc: d });
    let msg;
    if (stopping) {
      // Only records the request. The scheduled check before publishing turns the Metricool post into a draft and sets status "stopped".
      if (d.status !== "queued") return res.status(409).json({ error: "state", doc: d });
      if (!canStop(date)) return res.status(409).json({ error: "late", doc: d });
      d.stop_requested_at = b.action === "stop" ? now() : "";
      msg = `studio: ${b.action} ${date}`;
    } else if (b.action === "approve") {
      if (!d.audio_path) return res.status(409).json({ error: "no audio" });
      Object.assign(d, { status: "approved", decided_at: now() }); msg = `studio: approve ${date}`;
    } else if (b.action === "reject") {
      Object.assign(d, { status: "rejected", note: String(b.fix_content || "החלף נושא").slice(0, 2000), decided_at: now() }); msg = `studio: replace topic ${date}`;
    } else if (b.action === "fix") {
      const fc = String(b.fix_content || "").slice(0, 2000), fp = String(b.fix_pron || "").slice(0, 1000);
      if (!fc && !fp) return res.status(400).json({ error: "empty" });
      Object.assign(d, { status: "changes", fix_stage: "received", fix_content: fc, fix_pron: fp, fix_sent_at: now(),
        fix_error: "", fix_note: "", script_new: "", pron_map: [], decided_at: now() });
      msg = `studio: correction ${date}`;
    } else if (b.action === "edit") {
      // Direct text edit: the new script is saved at once; the voice worker (fix_stage "received") re-voices it in the background.
      const sc = String(b.script || "").trim().slice(0, 3000);
      const fp = String(b.fix_pron || "").slice(0, 1000);
      if (sc.length < 40) return res.status(400).json({ error: "short" });
      const hist = d.history || [];
      hist.push({ at: now(), edit: true, before: d.script || "", fix_pron: fp, by: "עריכה ישירה בדשבורד" });
      Object.assign(d, { script: sc, status: "changes", fix_stage: "received", fix_content: "", fix_pron: fp, fix_sent_at: now(),
        fix_error: "", fix_note: "", script_new: "", pron_map: [], history: hist, decided_at: now() });
      msg = `studio: direct script edit ${date}`;
    } else if (b.action === "post") {
      // Caption / first comment / YouTube title: saved at once, no new voice, status unchanged.
      const hist = d.history || [];
      const before = { caption: d.caption || "", first_comment: d.first_comment || "", yt_title: d.yt_title || "" };
      if (typeof b.caption === "string") d.caption = b.caption.trim().slice(0, 2200);
      if (typeof b.first_comment === "string") d.first_comment = b.first_comment.trim().slice(0, 1000);
      if (typeof b.yt_title === "string") d.yt_title = b.yt_title.trim().slice(0, 100);
      hist.push({ at: now(), post_edit: true, before, by: "עריכת כיתוב בדשבורד" });
      d.history = hist; msg = `studio: caption edit ${date}`;
    } else if (b.action === "unapprove") {
      if (d.status !== "approved") return res.status(409).json({ error: "state", doc: d });
      Object.assign(d, { status: "pending", decided_at: now() }); msg = `studio: undo approve ${date}`;
    } else return res.status(400).json({ error: "action" });
    const w = await writeJson(path, d, cur.sha, msg);
    if (w.ok) return res.status(200).json({ ok: true, doc: d });
    if (w.status !== 409 && w.status !== 422) return res.status(502).json({ error: "write " + w.status });
  }
  res.status(409).json({ error: "busy" });
};
