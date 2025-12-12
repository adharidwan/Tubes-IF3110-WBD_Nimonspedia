import jwt from "jsonwebtoken";
import redisClient from "../utils/redis.js";

function parsePhpSession(sessionData) {
  if (!sessionData) return null;

  try {
    const parsed = {};
    let pos = 0;

    while (pos < sessionData.length) {
      const keyEnd = sessionData.indexOf("|", pos);
      if (keyEnd === -1) break;
      const key = sessionData.substring(pos, keyEnd);
      pos = keyEnd + 1;

      const typePos = pos; // remember where the type marker is
      const type = sessionData[pos];
      pos += 2; // skip type and following ':'

      let value;

      if (type === "s") {
        const lenEnd = sessionData.indexOf(":", pos);
        if (lenEnd === -1) break;
        const strLen = parseInt(sessionData.substring(pos, lenEnd), 10);
        const quoteStart = lenEnd + 1;
        if (sessionData[quoteStart] !== '"') break;
        value = sessionData.substr(quoteStart + 1, strLen);
        pos = quoteStart + 1 + strLen + 2; // skip closing quote and semicolon
      } else if (type === "i") {
        const end = sessionData.indexOf(";", pos);
        if (end === -1) break;
        value = parseInt(sessionData.substring(pos, end), 10);
        pos = end + 1;
      } else if (type === "b") {
        const end = sessionData.indexOf(";", pos);
        if (end === -1) break;
        value = sessionData.substring(pos, end) === "1";
        pos = end + 1;
      } else if (type === "N") {
        // NULL value format: N; (no length marker)
        const end = sessionData.indexOf(";", typePos);
        pos = end === -1 ? sessionData.length : end + 1;
        value = null;
      } else {
        // Unsupported type
        break;
      }

      parsed[key] = value;
    }

    return parsed;
  } catch (error) {
    console.error("Error parsing PHP session:", error);
    return null;
  }
}

async function verifyPHPSession(sessionId) {
  try {
    const sessionKey = `sess:${sessionId}`;
    console.log("Looking for session key:", sessionKey);

    const sessionData = await redisClient.get(sessionKey);

    if (!sessionData) {
      console.log("Session not found in Redis:", sessionKey);
      return null;
    }

    console.log("Session data found");

    const userData = parsePhpSession(sessionData);

    if (!userData || !userData.user_id) {
      console.log("Invalid session data - no user_id found");
      return null;
    }

    return {
      user_id: userData.user_id,
      email: userData.email,
      role: userData.role,
      name: userData.name,
      store_id: userData.store_id || null,
    };
  } catch (error) {
    console.error("Session verification failed:", error.message);
    return null;
  }
}

function getSessionIdFromCookie(cookieString) {
  if (!cookieString) {
    console.log("No cookie string provided");
    return null;
  }

  console.log("Received cookies:", cookieString);

  const cookies = cookieString.split("; ");
  const sessionCookie = cookies.find((c) => c.startsWith("PHPSESSID="));

  if (!sessionCookie) {
    console.log("PHPSESSID not found. Available cookies:", cookies);
    return null;
  }

  const sessionId = sessionCookie.split("=")[1];
  console.log("Extracted session ID:", sessionId);
  return sessionId;
}

async function authenticateSocket(socket, next) {
  try {
    const token = socket.handshake.auth.token;
    const cookieString = socket.handshake.headers.cookie;

    console.log("=== WebSocket Auth Attempt ===");
    console.log("Has token:", !!token);
    console.log("Has cookies:", !!cookieString);

    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.role !== "ADMIN") {
          return next(new Error("Unauthorized JWT role"));
        }

        socket.userId = decoded.userId;
        socket.userRole = "ADMIN";
        socket.userEmail = decoded.email;
        console.log("Admin authenticated via JWT:", socket.userEmail);
        return next();
      } catch (jwtError) {
        console.log("Invalid JWT:", jwtError.message);
        return next(new Error("Invalid JWT token"));
      }
    }

    const sessionId = getSessionIdFromCookie(cookieString);

    if (sessionId) {
      const user = await verifyPHPSession(sessionId);

      if (user) {
        socket.userId = user.user_id;
        socket.userRole = user.role;
        socket.userEmail = user.email;
        socket.storeId = user.store_id || null;

        console.log(`${user.role} authenticated via PHP session:`, user.email);
        return next();
      }
    }

    console.log("Authentication failed - no valid session");
    return next(new Error("Authentication required"));
  } catch (error) {
    console.error("Socket authentication error:", error);
    return next(new Error("Authentication failed"));
  }
}

async function authenticateSessionFastify(request, reply) {
  try {
    const cookieString = request.headers.cookie;
    const sessionId = getSessionIdFromCookie(cookieString);

    if (!sessionId) {
      return reply.code(401).send({
        success: false,
        message: "Authentication required",
      });
    }

    const user = await verifyPHPSession(sessionId);

    if (!user) {
      return reply.code(401).send({
        success: false,
        message: "Invalid session",
      });
    }

    request.user = user;
    return;
  } catch (error) {
    console.error("Session authentication error:", error);
    return reply.code(401).send({
      success: false,
      message: "Authentication failed",
    });
  }
}

async function authenticateAdminFastify(request, reply) {
  try {
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return reply.code(401).send({
        success: false,
        message: "Authorization token required",
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "ADMIN") {
      return reply.code(403).send({
        success: false,
        message: "Admin access required",
      });
    }

    request.admin = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
    return;
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return reply.code(401).send({
        success: false,
        message: "Token expired",
      });
    }
    return reply.code(401).send({
      success: false,
      message: "Invalid token",
    });
  }
}

async function authenticateRequest(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authorization token required",
      });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "ADMIN") {
      return res.status(403).json({
        success: false,
        message: "Admin access required",
      });
    }

    req.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Token expired",
      });
    }
    return res.status(401).json({
      success: false,
      message: "Invalid token",
    });
  }
}

function generateAdminToken(user) {
  return jwt.sign(
    {
      userId: user.user_id,
      email: user.email,
      role: user.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    }
  );
}

export {
  authenticateSocket,
  authenticateSessionFastify,
  authenticateAdminFastify,
  authenticateRequest,
  generateAdminToken,
  verifyPHPSession,
  getSessionIdFromCookie,
};
