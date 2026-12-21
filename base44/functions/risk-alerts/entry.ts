// base44/functions/risk-alerts/entry.ts
//
// Re-scores every active agent passport and alerts the owner the moment an
// agent crosses into the high-risk band. Run by the "Risk Threshold Alerts"
// workflow; safe to run as often as you like — an alert only goes out on the
// crossing itself, so a fleet that stays high is not re-mailed every run.
//
// The score is the same one the Executive dashboard plots (shared/riskScore.ts).

import { createClientFromRequest } from "npm:@base44/sdk@0.8.52";
import { rows, now } from "../../shared/engine.ts";
import { HIGH_RISK_THRESHOLD, OBSERVATION_WINDOW_DAYS, riskBand, riskDrivers, riskScore } from "../../shared/riskScore.ts";

const APP_URL = "https://venus-shield-122.base44.app";
const COOLDOWN_HOURS = 24;

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function alertHtml({ agent, score, drivers }) {
  const driversHtml = drivers.map((d) => `<li style="margin-bottom:4px">${esc(d)}</li>`).join("");
  return `<div style="font-family:Inter,Arial,sans-serif;background:#070e17;color:#f9fafb;padding:24px">
  <div style="max-width:560px;margin:0 auto;border:1px solid #253246;border-radius:14px;overflow:hidden">
    <div style="background:#d4af35;color:#070e17;padding:14px 18px">
      <div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.85">Venus Shield</div>
      <div style="font-size:16px;font-weight:700">High-risk agent detected</div>
    </div>
    <div style="padding:18px">
      <p style="margin:0 0 14px;color:#cbd5e1;font-size:13px;line-height:1.6">
        <b style="color:#f9fafb">${esc(agent.name)}</b> (${esc(agent.agent_id)}) has crossed the high-risk threshold
        and now scores <b style="color:#ef4444">${score}/100</b>.
      </p>
      <div style="font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#94a3b8;font-weight:600;margin-bottom:6px">
        What is driving the score
      </div>
      <ul style="margin:0 0 16px;padding-left:18px;color:#cbd5e1;font-size:13px;line-height:1.6">${driversHtml}</ul>
      <a href="${APP_URL}/passports/${encodeURIComponent(agent.id)}" style="display:inline-block;background:#d4af35;color:#070e17;text-decoration:none;padding:10px 18px;border-radius:9px;font-size:13px;font-weight:600">
        Review the passport
      </a>
      <p style="margin:16px 0 0;font-size:11px;color:#94a3b8">
        Owner: ${esc(agent.owner_name)} &middot; Threshold: ${HIGH_RISK_THRESHOLD}/100 &middot; Window: last ${OBSERVATION_WINDOW_DAYS} days
      </p>
    </div>
  </div>
  <p style="max-width:560px;margin:16px auto 0;font-size:11px;color:#64748b">
    Automated risk notification from Venus Shield. You are receiving this because you own this agent passport.
  </p>
</div>`;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch(() => null);
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "admin") return Response.json({ error: "Forbidden" }, { status: 403 });

    const db = base44.asServiceRole.entities;
    const agents = rows(await db.ShieldAgent.list()).filter((a) => a.is_active !== false);
    if (!agents.length) return Response.json({ checked: 0, alerted: [], failed: [], note: "No active agents." });

    const since = new Date(Date.now() - OBSERVATION_WINDOW_DAYS * 86400000).toISOString();
    const actions = rows(await db.ActionRecord.filter({ created_date: { $gte: since } }, { limit: 2000 }));

    const byAgent = new Map();
    for (const a of actions) {
      if (!a.agent_id) continue;
      if (!byAgent.has(a.agent_id)) byAgent.set(a.agent_id, []);
      byAgent.get(a.agent_id).push(a);
    }

    let adminEmails = null;
    const getAdminEmails = async () => {
      if (adminEmails) return adminEmails;
      const admins = rows(await db.User.filter({ role: "admin" }));
      adminEmails = admins.map((a) => a.email).filter(Boolean);
      return adminEmails;
    };

    const alerted = [];
    const failed = [];

    for (const agent of agents) {
      const list = byAgent.get(agent.agent_id) || [];
      const score = riskScore(agent, list);
      const band = riskBand(score);

      if (agent.risk_alert_band === band && agent.risk_alert_score === score) continue;

      const patch = { risk_alert_band: band, risk_alert_score: score };
      const crossed = band === "high" && agent.risk_alert_band !== "high";

      if (crossed) {
        const lastSent = agent.risk_alert_sent_at ? new Date(agent.risk_alert_sent_at).getTime() : 0;
        const coolingDown = Date.now() - lastSent < COOLDOWN_HOURS * 3600000;

        if (!coolingDown) {
          const subject = `[Venus Shield] High risk: ${agent.name || agent.agent_id} scored ${score}/100`;
          const body = alertHtml({ agent, score, drivers: riskDrivers(agent, list) });

          const send = (to) =>
            base44.asServiceRole.integrations.Core.SendEmail({ to, subject, body, category: "transactional" })
              .then(() => true)
              .catch(() => false);

          let delivered = false;
          if (agent.owner_email) delivered = await send(agent.owner_email);
          if (!delivered) {
            for (const email of await getAdminEmails()) {
              delivered = await send(email);
              if (delivered) break;
            }
          }

          if (delivered) {
            patch.risk_alert_sent_at = now();
            alerted.push({ agent_id: agent.agent_id, name: agent.name, score, to: agent.owner_email || "admins" });
          } else {
            failed.push({ agent_id: agent.agent_id, name: agent.name, score, reason: "No deliverable recipient" });
          }
        }
      }

      await db.ShieldAgent.update(agent.id, patch);
    }

    return Response.json({
      checked: agents.length,
      threshold: HIGH_RISK_THRESHOLD,
      alerted,
      failed,
    });
  } catch (error) {
    return Response.json({ error: error.message || "Risk scoring failed." }, { status: 500 });
  }
}