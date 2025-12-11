import adminService from "./admin.service.js";
import { authenticateAdminFastify, generateAdminToken } from "../../middleware/auth.js";

function toNumber(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function sanitizeFlags(rawFlags, minReasonLength) {
  const parsed = {};
  if (!rawFlags || typeof rawFlags !== "object") return parsed;

  adminService.FEATURE_KEYS.forEach((key) => {
    const value = rawFlags[key];
    if (!value || typeof value.is_enabled !== "boolean") return;

    const reason = (value.reason || "").toString().trim();
    if (value.is_enabled === false && reason.length < minReasonLength) {
      throw new Error(`Alasan minimal ${minReasonLength} karakter untuk mematikan ${key}`);
    }

    parsed[key] = {
      is_enabled: value.is_enabled,
      reason: value.is_enabled ? null : reason,
    };
  });

  return parsed;
}

export default async function adminRoutes(fastify) {
  fastify.post("/login", async (request, reply) => {
    try {
      const { email, password } = request.body || {};
      if (!email || !password) {
        return reply.code(400).send({ success: false, message: "Email dan password wajib diisi" });
      }

      const admin = await adminService.findAdminByEmail(email);
      if (!admin) {
        return reply.code(401).send({ success: false, message: "Kredensial tidak valid" });
      }

      const validPassword = await adminService.verifyPassword(password, admin.password);
      if (!validPassword) {
        return reply.code(401).send({ success: false, message: "Kredensial tidak valid" });
      }

      const token = generateAdminToken(admin);
      return reply.send({
        success: true,
        token,
        user: {
          user_id: admin.user_id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
        },
      });
    } catch (error) {
      console.error("POST /api/admin/login error:", error);
      return reply.code(500).send({ success: false, message: "Login gagal" });
    }
  });

  fastify.get("/me", { preHandler: authenticateAdminFastify }, async (request, reply) => {
    return reply.send({
      success: true,
      data: request.admin,
    });
  });

  fastify.get("/users", { preHandler: authenticateAdminFastify }, async (request, reply) => {
    try {
      const { search = "", role = "", page = 1, pageSize = 10 } = request.query || {};
      const result = await adminService.getUsers({
        search: search.toString().trim().toLowerCase(),
        role: role ? role.toString().toUpperCase() : "",
        page: toNumber(page, 1),
        pageSize: toNumber(pageSize, 10),
      });

      return reply.send({
        success: true,
        ...result,
      });
    } catch (error) {
      console.error("GET /api/admin/users error:", error);
      return reply.code(500).send({ success: false, message: "Gagal memuat daftar user" });
    }
  });

  fastify.get("/users/:userId/feature-flags", { preHandler: authenticateAdminFastify }, async (request, reply) => {
    const userId = Number(request.params.userId);
    if (!userId) {
      return reply.code(400).send({ success: false, message: "User tidak valid" });
    }

    try {
      const user = await adminService.ensureUserExists(userId);
      if (!user) {
        return reply.code(404).send({ success: false, message: "User tidak ditemukan" });
      }

      const flags = await adminService.getUserFlags(userId);
      return reply.send({
        success: true,
        data: {
          user,
          ...flags,
        },
      });
    } catch (error) {
      console.error("GET /api/admin/users/:id/feature-flags error:", error);
      return reply.code(500).send({ success: false, message: "Gagal memuat flags" });
    }
  });

  fastify.put("/users/:userId/feature-flags", { preHandler: authenticateAdminFastify }, async (request, reply) => {
    const userId = Number(request.params.userId);
    if (!userId) {
      return reply.code(400).send({ success: false, message: "User tidak valid" });
    }

    try {
      const user = await adminService.ensureUserExists(userId);
      if (!user) {
        return reply.code(404).send({ success: false, message: "User tidak ditemukan" });
      }

      const parsedFlags = sanitizeFlags(request.body?.flags, 10);
      if (!Object.keys(parsedFlags).length) {
        return reply.code(400).send({ success: false, message: "Tidak ada perubahan flags" });
      }

      const updated = await adminService.updateUserFlags(userId, parsedFlags);
      return reply.send({
        success: true,
        data: updated,
      });
    } catch (error) {
      const message = error?.message || "Gagal memperbarui flags";
      const status = message.startsWith("Alasan minimal") ? 400 : 500;
      console.error("PUT /api/admin/users/:id/feature-flags error:", error);
      return reply.code(status).send({ success: false, message });
    }
  });

  fastify.get("/global-flags", { preHandler: authenticateAdminFastify }, async (request, reply) => {
    try {
      const data = await adminService.getGlobalFlags();
      return reply.send({ success: true, data });
    } catch (error) {
      console.error("GET /api/admin/global-flags error:", error);
      return reply.code(500).send({ success: false, message: "Gagal memuat global flags" });
    }
  });

  fastify.put("/global-flags", { preHandler: authenticateAdminFastify }, async (request, reply) => {
    try {
      const parsedFlags = sanitizeFlags(request.body?.flags, 20);
      if (!Object.keys(parsedFlags).length) {
        return reply.code(400).send({ success: false, message: "Tidak ada perubahan flags" });
      }

      const data = await adminService.updateGlobalFlags(parsedFlags);
      return reply.send({ success: true, data });
    } catch (error) {
      const message = error?.message || "Gagal memperbarui global flags";
      const status = message.startsWith("Alasan minimal") ? 400 : 500;
      console.error("PUT /api/admin/global-flags error:", error);
      return reply.code(status).send({ success: false, message });
    }
  });
}


