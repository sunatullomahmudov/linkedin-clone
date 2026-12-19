const windowMs = 60_000;
const maxAttempts = 5;
const attempts = new Map();

// Periodic cleanup keeps old IP addresses out of memory.
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of attempts) {
    if (entry.expires <= now) attempts.delete(ip);
  }
}, windowMs).unref();

export function limitLogin(req, res, next) {
  const ip = req.ip;
  const now = Date.now();
  let entry = attempts.get(ip);
  if (!entry || entry.expires <= now) {
    entry = { count: 0, expires: now + windowMs };
    attempts.set(ip, entry);
  }
  if (entry.count >= maxAttempts) {
    res.set("Retry-After", String(Math.ceil((entry.expires - now) / 1000)));
    return res.status(429).json({ message: "Too many login attempts. Try again in one minute." });
  }
  entry.count++;
  next();
}
