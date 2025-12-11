import bcrypt from "bcryptjs";
import db from "../../utils/db.js";

const FEATURE_KEYS = ["checkout_enabled", "chat_enabled", "auction_enabled"];

function buildBaseFlags(source = "default") {
  const base = {};
  FEATURE_KEYS.forEach((key) => {
    base[key] = {
      is_enabled: true,
      reason: null,
      updated_at: null,
      source,
    };
  });
  return base;
}

function applyRowsToFlags(rows, source) {
  const flags = buildBaseFlags(source);
  rows.forEach((row) => {
    if (FEATURE_KEYS.includes(row.feature_name)) {
      flags[row.feature_name] = {
        is_enabled: row.is_enabled,
        reason: row.reason,
        updated_at: row.updated_at,
        source,
      };
    }
  });
  return flags;
}

function computeEffectiveFlags(userFlags, globalFlags) {
  const effective = buildBaseFlags();

  FEATURE_KEYS.forEach((key) => {
    const userFlag = userFlags[key] || buildBaseFlags("user")[key];
    const globalFlag = globalFlags[key] || buildBaseFlags("global")[key];

    const userEnabled = userFlag.is_enabled ?? true;
    const globalEnabled = globalFlag.is_enabled ?? true;

    const isEnabled = Boolean(userEnabled && globalEnabled);
    const reason = !globalEnabled ? globalFlag.reason : !userEnabled ? userFlag.reason : null;
    const source = !globalEnabled ? "global" : !userEnabled ? "user" : "default";

    effective[key] = {
      is_enabled: isEnabled,
      reason,
      updated_at: !isEnabled ? userFlag.updated_at || globalFlag.updated_at : null,
      source,
    };
  });

  return effective;
}

async function findAdminByEmail(email) {
  const { rows } = await db.query(
    `
    SELECT user_id, email, password, role, name
    FROM users
    WHERE email = $1 AND role = 'ADMIN'
    LIMIT 1
    `,
    [email]
  );
  return rows[0] || null;
}

async function verifyPassword(plain, hashed) {
  if (!hashed) return false;
  const normalizedHash = hashed.replace(/^\$2y\$/, "$2a$");
  return bcrypt.compare(plain, normalizedHash);
}

async function getUsers({ search, role, page = 1, pageSize = 10 }) {
  const safePage = Number.isFinite(page) && page > 0 ? page : 1;
  const safeLimit = Math.min(Math.max(pageSize || 10, 1), 50);
  const offset = (safePage - 1) * safeLimit;

  const filters = [];
  const params = [];

  if (role) {
    const normalizedRole = role.toUpperCase();
    params.push(normalizedRole);
    filters.push(`role = $${params.length}`);
  }

  if (search) {
    const term = `%${search.toLowerCase()}%`;
    params.push(term);
    const nameIdx = params.length;
    params.push(term);
    const emailIdx = params.length;
    filters.push(`(LOWER(name) LIKE $${nameIdx} OR LOWER(email) LIKE $${emailIdx})`);
  }

  const whereClause = filters.length ? `WHERE role != 'ADMIN' AND ${filters.join(" AND ")}` : `WHERE role != 'ADMIN'`;

  const listParams = [...params, safeLimit, offset];
  const { rows } = await db.query(
    `
    SELECT
      user_id,
      name,
      email,
      role,
      balance,
      created_at,
      (
        SELECT COUNT(*)::int
        FROM user_feature_access ufa
        WHERE ufa.user_id = users.user_id
          AND ufa.is_enabled = FALSE
      ) AS disabled_flags
    FROM users
    ${whereClause}
    ORDER BY created_at DESC
    LIMIT $${params.length + 1} OFFSET $${params.length + 2}
    `,
    listParams
  );

  const { rows: countRows } = await db.query(
    `
    SELECT COUNT(*)::int AS total
    FROM users
    ${whereClause}
    `,
    params
  );

  const total = countRows[0]?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));

  return {
    users: rows,
    total,
    totalPages,
    page: safePage,
    pageSize: safeLimit,
  };
}

async function ensureUserExists(userId) {
  const { rows } = await db.query(
    `
    SELECT user_id, name, email, role
    FROM users
    WHERE user_id = $1
    `,
    [userId]
  );
  return rows[0] || null;
}

async function getUserFlags(userId) {
  const { rows: userRows } = await db.query(
    `
    SELECT feature_name, is_enabled, reason, updated_at
    FROM user_feature_access
    WHERE user_id = $1
    `,
    [userId]
  );

  const { rows: globalRows } = await db.query(
    `
    SELECT feature_name, is_enabled, reason, updated_at
    FROM user_feature_access
    WHERE user_id IS NULL
    `,
    []
  );

  const userFlags = applyRowsToFlags(userRows, "user");
  const globalFlags = applyRowsToFlags(globalRows, "global");
  const effective_flags = computeEffectiveFlags(userFlags, globalFlags);

  return { user_flags: userFlags, global_flags: globalFlags, effective_flags };
}

async function upsertFlag({ userId, featureName, isEnabled, reason }) {
  const targetUserId = typeof userId === "number" ? userId : null;
  await db.query(
    `
    INSERT INTO user_feature_access (user_id, feature_name, is_enabled, reason, updated_at)
    VALUES ($1, $2, $3, $4, NOW())
    ON CONFLICT (user_id, feature_name)
    DO UPDATE SET
      is_enabled = EXCLUDED.is_enabled,
      reason = EXCLUDED.reason,
      updated_at = NOW()
    `,
    [targetUserId, featureName, isEnabled, reason || null]
  );
}

async function updateUserFlags(userId, flags) {
  const entries = Object.entries(flags || {}).filter(([key, value]) => FEATURE_KEYS.includes(key) && value && typeof value.is_enabled === "boolean");

  for (const [featureName, value] of entries) {
    await upsertFlag({
      userId,
      featureName,
      isEnabled: Boolean(value.is_enabled),
      reason: value.is_enabled ? null : value.reason || null,
    });
  }

  return getUserFlags(userId);
}

async function getGlobalFlags() {
  const { rows } = await db.query(
    `
    SELECT feature_name, is_enabled, reason, updated_at
    FROM user_feature_access
    WHERE user_id IS NULL
    `,
    []
  );

  const global_flags = applyRowsToFlags(rows, "global");
  return { global_flags };
}

async function updateGlobalFlags(flags) {
  const entries = Object.entries(flags || {}).filter(([key, value]) => FEATURE_KEYS.includes(key) && value && typeof value.is_enabled === "boolean");

  for (const [featureName, value] of entries) {
    await upsertFlag({
      userId: null,
      featureName,
      isEnabled: Boolean(value.is_enabled),
      reason: value.is_enabled ? null : value.reason || null,
    });
  }

  const { global_flags } = await getGlobalFlags();
  return { global_flags };
}

export default {
  FEATURE_KEYS,
  findAdminByEmail,
  verifyPassword,
  getUsers,
  ensureUserExists,
  getUserFlags,
  updateUserFlags,
  getGlobalFlags,
  updateGlobalFlags,
};


