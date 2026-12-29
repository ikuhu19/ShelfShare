const crypto = require("crypto");

const getSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must be configured with at least 32 characters.");
  }
  return secret;
};

const createToken = (userId) => {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payload = Buffer.from(JSON.stringify({
    sub: String(userId),
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7
  })).toString("base64url");
  const input = `${header}.${payload}`;
  const signature = crypto.createHmac("sha256", getSecret()).update(input).digest("base64url");
  return `${input}.${signature}`;
};

const authenticate = (req, res, next) => {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");
    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ success: false, message: "Please log in to continue." });
    }

    const parts = token.split(".");
    if (parts.length !== 3) throw new Error("Invalid token");
    const input = `${parts[0]}.${parts[1]}`;
    const expected = crypto.createHmac("sha256", getSecret()).update(input).digest();
    const actual = Buffer.from(parts[2], "base64url");
    if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
      throw new Error("Invalid token");
    }

    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    if (!payload.sub || !Number.isInteger(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) {
      throw new Error("Expired token");
    }
    req.user = { id: Number(payload.sub) };
    if (!Number.isSafeInteger(req.user.id) || req.user.id <= 0) throw new Error("Invalid user");
    return next();
  } catch (error) {
    if (error.message.includes("JWT_SECRET")) {
      return res.status(500).json({ success: false, message: "Authentication is not configured on the server." });
    }
    return res.status(401).json({ success: false, message: "Your session is invalid or has expired. Please log in again." });
  }
};

module.exports = { authenticate, createToken };
