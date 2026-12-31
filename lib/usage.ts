import { BILLABLE_EVENTS } from "./plans";
import { isDatabaseConfigured } from "./db";

export async function getUsageStatus() {
  if (!isDatabaseConfigured()) {
    return { allowed: true, used: 0, limit: null as number | null, plan: "free" };
  }
  return { allowed: true, used: 0, limit: 500, plan: "free", anonymous: true };
}

export async function assertBillableAction(eventType: string) {
  if (!BILLABLE_EVENTS.has(eventType)) return { ok: true as const };
  const status = await getUsageStatus();
  if (status.allowed) return { ok: true as const };
  return { ok: false as const, status };
}
