import pino, { type Logger, type LoggerOptions } from 'pino'

type Severity =
  | 'DEFAULT'
  | 'DEBUG'
  | 'INFO'
  | 'NOTICE'
  | 'WARNING'
  | 'ERROR'
  | 'CRITICAL'
  | 'ALERT'
  | 'EMERGENCY'

function levelToSeverity(level: string): Severity {
  switch (level) {
    case 'trace':
    case 'debug':
      return 'DEBUG'
    case 'info':
      return 'INFO'
    case 'warn':
      return 'WARNING'
    case 'error':
    case 'fatal':
      return 'ERROR'
    default:
      return 'DEFAULT'
  }
}

const options: LoggerOptions = {
  level: process.env.LOG_LEVEL ?? 'info',
  timestamp: pino.stdTimeFunctions.isoTime,
  formatters: {
    level(label) {
      return { level: label, severity: levelToSeverity(label) }
    },
  },
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.body.password',
      'req.body.token',
      'res.headers["set-cookie"]',
    ],
    remove: true,
  },
}

export const baseLogger: Logger = pino(options)
