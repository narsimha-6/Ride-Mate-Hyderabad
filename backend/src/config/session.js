const DEFAULT_SESSION_TTL_SECONDS = 24 * 60 * 60

function getSessionTtlSeconds(value = process.env.SESSION_TTL_SECONDS) {
  if (value === undefined || value === '') return DEFAULT_SESSION_TTL_SECONDS

  const ttlSeconds = Number(value)
  if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
    throw new Error('SESSION_TTL_SECONDS must be a positive whole number.')
  }

  return ttlSeconds
}

function getTrustProxyHops(value = process.env.TRUST_PROXY_HOPS) {
  if (value === undefined || value === '') return 0
  if (!/^\d+$/.test(value)) {
    throw new Error('TRUST_PROXY_HOPS must be a non-negative whole number.')
  }

  const hops = Number(value)
  if (!Number.isSafeInteger(hops)) {
    throw new Error('TRUST_PROXY_HOPS must be a non-negative whole number.')
  }

  return hops
}

function createSessionCookieOptions(environment = process.env.NODE_ENV) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: environment === 'production',
    maxAge: getSessionTtlSeconds() * 1000,
  }
}

const sessionCookieOptions = createSessionCookieOptions()
const sessionTtlSeconds = getSessionTtlSeconds()
const trustProxyHops = getTrustProxyHops()

module.exports = {
  createSessionCookieOptions,
  getSessionTtlSeconds,
  getTrustProxyHops,
  sessionCookieOptions,
  sessionTtlSeconds,
  trustProxyHops,
}
