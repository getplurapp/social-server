// logger/index.ts
export * from './scoped'

// 🚨 IMPORTANT
// Do not log req.body / req.query directly.
// Always use requestMeta(req).
