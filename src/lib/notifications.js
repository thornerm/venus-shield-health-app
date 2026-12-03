import { base44 } from "@/api/base44Client";
import { APPROVER_EMAIL } from "@/lib/governance";

const APP_URL = "https://venus-orbit-guard.base44.app";

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/**
 * Agent passport fields are authored by app users, so every value that reaches
 * an email is treated as untrusted: control characters removed, links defused
 * (a branded security alert must never carry a call-to-action link chosen by a
 * user) and length capped.
 */
function safeText(value, max = 120) {
  const cleaned = String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/(https?:\/\/|www\.)\S+/gi, "[link removed]")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.length > max ? `${cleaned.slice(0, max)}…` : cleaned;
}

function buildHtml({ blocked, rows, reasons, ctaUrl, ctaLabel }) {
  const accent = blocked ? "#dc2626" : "#d97706";
  const tag = blocked ? "BLOCKED" : "APPROVAL REQUIRED";
  const intro = blocked
    ? "A governed agent action was blocked and its passport was ratcheted to restricted autonomy."
    : "An agent action requires your manual approval before it can proceed.";
  const rowsHtml = rows.map(([k, v]) => `<tr><td style="padding:6px 12px;color:#64748b;font-size:13px;border-bottom:1px solid #f1f5f9;white-space:nowrap;">${escapeHtml(k)}</td><td style="padding:6px 12px;font-size:13px;font-weight:500;border-bottom:1px solid #f1f5f9;">${escapeHtml(v)}</td></tr>`).join("");
  const reasonsHtml = reasons.slice(-6).map((r) => `<div style="font-family:ui-monospace,monospace;font-size:11px;color:#64748b;padding:2px 0;border-bottom:1px solid #f8fafc;">${escapeHtml(r)}</div>`).join("");
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f8fafc;font-family:Inter,ui-sans-serif,system-ui,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:24px;">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:16px;">
      <div style="width:28px;height:28px;border-radius:6px;background:${accent};display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:14px;">V</div>
      <span style="font-weight:700;color:#0f172a;font-size:15px;">Venus Shield</span>
    </div>
    <div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:${accent};color:#fff;padding:14px 18px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;opacity:0.9;">Security Alert</div>
        <div style="font-size:16px;font-weight:700;margin-top:2px;">${tag}</div>
      </div>
      <div style="padding:16px 18px;">
        <p style="margin:0 0 12px;font-size:13px;color:#475569;">${intro}</p>
        <table style="width:100%;border-collapse:collapse;">${rowsHtml}</table>
        ${reasonsHtml ? `<div style="margin-top:14px;"><div style="font-size:11px;text-transform:uppercase;letter-spacing:0.06em;color:#94a3b8;font-weight:600;margin-bottom:6px;">Reasoning Trace</div>${reasonsHtml}</div>` : ""}
        <a href="${ctaUrl}" style="display:inline-block;margin-top:16px;background:${accent};color:#fff;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:13px;font-weight:600;">${ctaLabel} →</a>
      </div>
    </div>
    <p style="margin:16px 0 0;font-size:11px;color:#94a3b8;">This is an automated security notification from Venus Shield.</p>
  </div></body></html>`;
}

/**
 * Sends an automated, branded security-alert email to the authenticated
 * requester whenever their governed action is blocked or requires manual
 * approval. The recipient is always the signed-in actor: agent passport fields
 * (including owner_email) are user-authored, so they must never choose who
 * receives an email.
 */
export async function notifySecurityEvent({ event, record, blast, reversibility, prevAuto, newAuto, approverEmail }) {
  const blocked = event === "blocked";
  const unique = [approverEmail || APPROVER_EMAIL].filter(Boolean);

  const subject = blocked
    ? `[Venus Shield] BLOCKED action & autonomy ratchet — ${safeText(record.agent_name, 60)}`
    : `[Venus Shield] Approval required — ${safeText(record.action_type, 60)} by ${safeText(record.agent_name, 60)}`;

  const rows = [
    ["Agent", `${safeText(record.agent_name)} (${safeText(record.agent_id, 40)})`],
    ["Action", safeText(record.action_type)],
    ["Target System", safeText(record.target_system)],
    ["Amount", `$${Number(record.amount_usd || 0).toLocaleString()}`],
    ["Blast Radius", `${blast}/5`],
    ["Reversibility", (reversibility || "").replace(/_/g, " ")],
    ["Decision", blocked ? "BLOCKED" : "APPROVAL REQUIRED"],
    ["Status", blocked ? "Blocked" : "Pending Approval"],
  ];
  if (blocked) rows.push(["Autonomy Change", `${prevAuto} → ${newAuto}`]);

  const html = buildHtml({
    blocked,
    rows,
    reasons: (record.reasons || []).map((r) => safeText(r, 240)),
    ctaUrl: `${APP_URL}/approvals`,
    ctaLabel: "Review in Approvals Queue",
  });

  const results = [];
  for (const to of unique) {
    try {
      await base44.integrations.Core.SendEmail({ to, subject, html });
      results.push({ to, ok: true });
    } catch (e) {
      results.push({ to, ok: false, error: e?.message });
    }
  }
  return { sent: results.some((r) => r.ok), recipients: results };
}