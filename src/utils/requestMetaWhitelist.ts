/**
 * Global allowlist of request keys that are SAFE to log.
 * Everything else is dropped.
 *
 * Use dot-notation for nested keys.
 */
export const REQUEST_META_ALLOWLIST = {
  query: ['page', 'limit', 'sort', 'order', 'filter', 'search'],

  params: ['id', 'userId', 'loanId', 'dealerId'],

  body: [
    // auth-safe
    'username',
    'email',

    // pagination / flags
    'action',
    'type',

    // NEVER passwords, tokens, codes
  ],

  headers: ['user-agent', 'content-type', 'content-length'],
} as const
