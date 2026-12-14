const { createVerify } = require('node:crypto');
const axios = require('axios');
let certificates = {};
let expires = 0;
async function verifyToken(token, projectId) {
  if (!projectId) throw new Error('Firebase project not configured');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid token');
  const [header, payload] = parts.slice(0, 2).map(p => JSON.parse(Buffer.from(p, 'base64url').toString()));
  const now = Math.floor(Date.now() / 1000);
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' ||
      payload.aud !== projectId || payload.iss !== 'https://securetoken.google.com/' + projectId ||
      typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128 ||
      !Number.isFinite(payload.exp) || payload.exp <= now ||
      !Number.isFinite(payload.iat) || payload.iat > now ||
      !Number.isFinite(payload.auth_time) || payload.auth_time > now) throw new Error('Invalid claims');
  if (Date.now() >= expires) {
    const response = await axios.get('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com', { timeout: 5000 });
    certificates = response.data;
    const maxAge = /max-age=(\d+)/.exec(response.headers['cache-control'] || '');
    expires = Date.now() + Number(maxAge?.[1] || 60) * 1000;
  }
  if (!Object.hasOwn(certificates, header.kid)) throw new Error('Unknown key');
  const valid = createVerify('RSA-SHA256').update(parts.slice(0, 2).join('.')).verify(certificates[header.kid], Buffer.from(parts[2], 'base64url'));
  if (!valid) throw new Error('Invalid signature');
  return payload.sub;
}
async function requireAuth(req, res, next) {
  const match = /^Bearer (\S+)$/.exec(req.get('authorization') || '');
  if (!match) return res.status(401).json({ error: 'Authentication required' });
  if (!process.env.FIREBASE_PROJECT_ID) return res.status(503).json({ error: 'Authentication not configured' });
  try { req.uid = await verifyToken(match[1], process.env.FIREBASE_PROJECT_ID); }
  catch { return res.status(401).json({ error: 'Invalid or expired token' }); }
  next();
}
module.exports = { requireAuth, verifyToken };
