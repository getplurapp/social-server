import type { Request } from 'express'
import { REQUEST_META_ALLOWLIST } from './requestMetaWhitelist'
import { pickAllowed } from './pickAllowed'

function firstForwardedFor(req: Request): string | undefined {
  const xff = req.headers['x-forwarded-for']
  if (typeof xff !== 'string') return undefined
  return xff.split(',')[0]?.trim()
}

export function requestMeta(req: Request): Record<string, unknown> {
  return {
    // core
    requestId: req.id,
    method: req.method,
    path: req.path,

    // auth
    userId: req.user?.id,
    username: req.user && 'username' in req.user ? req.user.username : undefined,

    // client
    ip: firstForwardedFor(req) ?? req.ip,
    userAgent: req.headers['user-agent'],

    // safe, whitelisted request data
    query: pickAllowed(req.query, REQUEST_META_ALLOWLIST.query),
    params: pickAllowed(req.params, REQUEST_META_ALLOWLIST.params),
    body: pickAllowed(req.body, REQUEST_META_ALLOWLIST.body),
    headers: pickAllowed(req.headers, REQUEST_META_ALLOWLIST.headers),
  }
}
