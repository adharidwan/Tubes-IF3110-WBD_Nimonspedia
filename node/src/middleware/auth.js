import jwt from "jsonwebtoken";
import redisClient from "../utils/redis.js";

function parsePhpSession(sessionData) {
  if (!sessionData) return null;

  try {
    const parsed = {};
    const regex = /(\w+)\|([sibdNaOR]):(?:(\d+):)?(?:"([^"]*)"|([^;]*))/g;
    let match;

    while ((match = regex.exec(sessionData)) !== null) {
      const [, key, type, , quotedValue, rawValue] = match;
      const value = quotedValue !== undefined ? quotedValue : rawValue;
      
      if (type === 'i') {
        parsed[key] = parseInt(value);
      } else if (type === 's') {
        parsed[key] = value;
      } else if (type === 'b') {
        parsed[key] = value === '1';
      }
    }

    console.log("Parsed session data:", parsed);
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
        if (decoded.role === "ADMIN") {
          socket.userId = decoded.userId;
          socket.userRole = "ADMIN";
          socket.userEmail = decoded.email;
          console.log("Admin authenticated via JWT:", socket.userEmail);
          return next();
        }
      } catch (jwtError) {
        console.log("Invalid JWT:", jwtError.message);
        return next(new Error("Invalid JWT token"));
      }
    }

    const sessionId = getSessionIdFromCookie(cookieString);
    
    if (!sessionId) {
      console.log("No session ID found");
      return next(new Error("No session ID found"));
    }

    const user = await verifyPHPSession(sessionId);
    
    if (user) {
      socket.userId = user.user_id;
      socket.userRole = user.role;
      socket.userEmail = user.email;
      socket.storeId = user.store_id || null;
      
      console.log(`${user.role} authenticated:`, user.email, "ID:", user.user_id);
      return next();
    }

    console.log("Authentication failed - no valid session");
    return next(new Error("Authentication required"));
  } catch (error) {
    console.error("Socket authentication error:", error);
    return next(new Error("Authentication failed"));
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
  authenticateRequest,
  generateAdminToken,
  verifyPHPSession,
};
