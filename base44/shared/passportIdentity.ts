import { rows } from "./engine.ts";

// Query with service-role entities so hidden passports also count as collisions.
export async function passportMatches(entities, agentId) {
  return rows(await entities.ShieldAgent.filter({ agent_id: agentId }, { limit: 2 }));
}

export const passportCollisionMessage = "Multiple passports use this agent ID. Resolve the duplicate passports before continuing.";