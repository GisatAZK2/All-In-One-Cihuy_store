const RateLimitModel = require('../models/RateLimitModel');

const RATE_LIMIT = 5;
const WINDOW_MINUTES = 5;

async function detectSpam(req, _res, next) {
  const rawIp = (
    req.headers['x-forwarded-for'] ||
    req.ip ||
    req.connection?.remoteAddress ||
    ''
  )
    .split(',')[0]
    .trim();

  const ip = rawIp.replace(/^::ffff:/, '');
  const endpoint = req.originalUrl;
  const windowStart = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();

  try {
    const count = await RateLimitModel.countRecent({ ipAddress: ip, endpoint, sinceIso: windowStart });
    req.requireCaptcha = count >= RATE_LIMIT;

    await RateLimitModel.logHit({
      ipAddress: ip,
      endpoint,
      userAgent: req.headers['user-agent'] || null,
      email: req.body?.email || null,
    });
  } catch (err) {
    console.error('Rate limiter error:', err.message);
    req.requireCaptcha = false;
  }

  return next();
}

module.exports = detectSpam;
