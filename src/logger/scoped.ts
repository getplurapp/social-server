import type { Logger } from 'pino'
import { getLogger } from './getLogger'

/**
 * FACTORY CREATORS (ALS-safe)
 *
 * These return a FUNCTION, not a Logger.
 * The Logger is created only when the function is called at runtime,
 * so request context is always preserved.
 *
 * Safe to declare at top-of-file:
 *   const log = createServiceLog('AuthService')
 *
 * Usage:
 *   log().info('start')
 *   log('login').warn('invalid credentials')
 */

/* =========================
   SERVICE
   ========================= */
export function createServiceLog(service: string) {
  return (fn?: string): Logger =>
    getLogger().child({
      layer: 'service',
      service,
      ...(fn ? { fn } : {}),
    })
}

/* =========================
   CONTROLLER
   ========================= */
export function createControllerLog(controller: string) {
  return (action?: string): Logger =>
    getLogger().child({
      layer: 'controller',
      controller,
      ...(action ? { action } : {}),
    })
}

/* =========================
   REPOSITORY
   ========================= */
export function createRepoLog(repo: string, model?: string) {
  return (fn?: string): Logger =>
    getLogger().child({
      layer: 'repo',
      repo,
      ...(model ? { model } : {}),
      ...(fn ? { fn } : {}),
    })
}

/* =========================
   MIDDLEWARE
   ========================= */
export function createMiddlewareLog(name: string) {
  return (): Logger =>
    getLogger().child({
      layer: 'middleware',
      middleware: name,
    })
}
