import jwt from "jsonwebtoken";
import axios from "axios";

/**
 * Verify PHP session by calling PHP backend
 * @param {string} sessionId - PHP session ID from cookie
 * @returns {Promise<Object|null>} User data if valid, null otherwise
 */
async function verifyPHPSession(sessionId) {
  try {
    // Call PHP backend to verify session
    const response = await axios.get("http://php:80/api/auth/verify-session", {
      headers: {
        Cookie: `PHPSESSID=${sessionId}`,
      },
    });

    if (response.data.success && response.data.user) {
      return response.data.user;
    }
    return null;
  } catch (error) {
    console.error("Session verification failed:", error.message);
    return null;
  }
}

/**
 * Middleware to authenticate Socket.io connections
 * Verifies PHP session for buyer/seller or JWT for admin
 */
async function authenticateSocket(socket, next) {
  try {
    const token = socket.handshake.auth.token;
    const sessionId = socket.handshake.auth.sessionId;

    // Admin authentication (JWT)
    if (token) {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.role === "ADMIN") {
          socket.userId = decoded.userId;
          socket.userRole = "ADMIN";
          socket.userEmail = decoded.email;
          return next();
        }
      } catch (jwtError) {
        return next(new Error("Invalid JWT token"));
      }
    }

    // Buyer/Seller authentication (PHP session)
    if (sessionId) {
      const user = await verifyPHPSession(sessionId);
      if (user) {
        socket.userId = user.user_id;
        socket.userRole = user.role;
        socket.userEmail = user.email;
        socket.storeId = user.store_id || null;
        return next();
      }
    }

    // No valid authentication provided
    return next(new Error("Authentication required"));
  } catch (error) {
    console.error("Socket authentication error:", error);
    return next(new Error("Authentication failed"));
  }
}

/**
 * Middleware to authenticate HTTP requests to Node.js API
 * Used for admin API endpoints
 */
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

    // Attach user info to request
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

/**
 * Generate JWT token for admin login
 * @param {Object} user - User data
 * @returns {string} JWT token
 */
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

export { authenticateSocket, authenticateRequest, generateAdminToken, verifyPHPSession };
