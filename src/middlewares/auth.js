const jwt = require("jsonwebtoken");

function getUserFromToken(req) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) return null;

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error("JWT_SECRET is missing in .env");
    return jwt.verify(token, secret); // returns payload
  } catch (err) {
    return null; // invalid/expired token
  }
}

module.exports = { getUserFromToken };
