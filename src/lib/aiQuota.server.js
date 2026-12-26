// Configurable AI quota guard. Quotas are stored as AIConfig records (key + limit)
// so they can be changed from the data without touching the code. Defaults below
// are temporary demonstration values.

export const AI_QUOTA_DEFAULTS = {
  mentor: 10, // messages du mentor par étudiant et par jour
  direction: 20, // demandes à l'assistant de direction par coach et par jour
  agent: 10, // générations de collaborateurs IA par coach et par jour
  transformation: 40, // opérations du studio de transformation IA par coach et par jour
  global: 200, // plafond global de l'académie par jour
};

const FEATURE_LABELS = {
  mentor: "messages au mentor IA",
  direction: "demandes à l'assistant de direction",
  agent: "générations de collaborateurs IA",
  transformation: "opérations de transformation IA",
};

export const utcDay = (date = new Date()) => date.toISOString().slice(0, 10);

const page = (res) => (Array.isArray(res) ? res : res?.items ?? []);

async function readLimit(service, key, academyId) {
  const pick = async (query) => {
    try {
      const rows = page(await service.entities.AIConfig.filter(query, { limit: 1 }));
      const value = Number(rows[0]?.limit);
      if (Number.isFinite(value) && value >= 0) return value;
    } catch {
      /* configuration illisible */
    }
    return null;
  };
  if (academyId) {
    const own = await pick({ key, academy_id: academyId });
    if (own !== null) return own;
  }
  const global = await pick({ key });
  if (global !== null) return global;
  return AI_QUOTA_DEFAULTS[key];
}

export async function getQuotaLimits(service, academyId) {
  const keys = Object.keys(AI_QUOTA_DEFAULTS);
  const values = await Promise.all(keys.map((k) => readLimit(service, k, academyId)));
  return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
}

export function quotaMessage(feature, limit, scope = "user") {
  if (scope === "global") {
    return "Le plafond quotidien de l'académie pour l'IA est atteint. Réessayez demain.";
  }
  return `Vous avez atteint votre quota du jour (${limit} ${FEATURE_LABELS[feature] ?? "appels IA"}). Réessayez demain.`;
}

async function countLogs(service, query) {
  try {
    return await service.entities.AIUsageLog.count(query);
  } catch {
    return 0;
  }
}

export async function getUsage(service, { email, feature, academyId }) {
  const date = utcDay();
  const limits = await getQuotaLimits(service, academyId);
  const used = email
    ? await countLogs(service, { academy_id: academyId, user_email: email, feature, date, status: "ok" })
    : 0;
  return { used, limit: limits[feature] ?? 0, globalLimit: limits.global };
}

// Reserves one call. Logs are created before the model call so simultaneous calls
// are counted; a failed call is released with releaseQuota. Quotas are per academy.
export async function reserveQuota(service, { email, feature, academyId }) {
  const date = utcDay();
  const limits = await getQuotaLimits(service, academyId);
  const limit = limits[feature] ?? 0;
  const globalLimit = limits.global;

  const [used, globalUsed] = await Promise.all([
    countLogs(service, { academy_id: academyId, user_email: email, feature, date, status: "ok" }),
    countLogs(service, { academy_id: academyId, date, status: "ok" }),
  ]);

  const log = async (status) =>
    service.entities.AIUsageLog.create({
      academy_id: academyId,
      user_email: email,
      feature,
      date,
      at: new Date().toISOString(),
      status,
    });

  if (used >= limit) {
    await log("quota");
    return { allowed: false, scope: "user", used, limit, message: quotaMessage(feature, limit) };
  }
  if (globalUsed >= globalLimit) {
    await log("quota");
    return {
      allowed: false,
      scope: "global",
      used,
      limit,
      globalUsed,
      globalLimit,
      message: quotaMessage(feature, limit, "global"),
    };
  }

  const record = await log("ok");
  return { allowed: true, used: used + 1, limit, logId: record?.id ?? null };
}

export async function releaseQuota(service, logId) {
  if (!logId) return;
  try {
    await service.entities.AIUsageLog.update(logId, { status: "error" });
  } catch {
    /* libération best-effort */
  }
}