import jwt from "jsonwebtoken";
import redisClient from "../utils/redis.js";

function parsePhpSession(sessionData) {
  if (!sessionData) return null;

  try {
    const parsed = {};
    const pattern = /(\w+)\|([a-z]):(\d+):("[^"]*"|[^;]+);/g;
    let match;

    while ((match = pattern.exec(sessionData)) !== null) {
      const [, key, type, length, value] = match;
      
      if (type === 'i') {
        parsed[key] = parseInt(value);
      } else if (type === 's') {
        parsed[key] = value.replace(/^"|"$/g, '');
      } else if (type === 'b') {
        parsed[key] = value === '1';
      }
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
    const sessionData = await redisClient.get(sessionKey);

    if (!sessionData) {
      console.log("Session not found in Redis:", sessionKey);
      return null;
    }

    const userData = parsePhpSession(sessionData);

    if (!userData || !userData.user_id) {
      console.log("Invalid session data");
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
  if (!cookieString) return null;

  const cookies = cookieString.split("; ");
  const sessionCookie = cookies.find((c) => c.startsWith("PHPSESSID="));

  if (!sessionCookie) return null;

  return sessionCookie.split("=")[1];
}

async function authenticateSocket(socket, next) {
  try {
    const token = socket.handshake.auth.token;
    const cookieString = socket.handshake.headers.cookie;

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

    console.log("No valid authentication provided");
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
