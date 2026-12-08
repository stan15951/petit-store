const { AsyncLocalStorage } = require('async_hooks');
const pino = require('pino');

const correlationStore = new AsyncLocalStorage();

const baseLogger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
  base: {
    service: 'kusi-petit-store-api',
    env: process.env.NODE_ENV || 'development'
  },
  timestamp: pino.stdTimeFunctions.isoTime
});

const logger = {
  info(obj, msg) {
    const ctx = correlationStore.getStore();
    baseLogger.info({ ...(ctx || {}), ...(typeof obj === 'string' ? {} : obj) }, typeof obj === 'string' ? obj : msg);
  },
  warn(obj, msg) {
    const ctx = correlationStore.getStore();
    baseLogger.warn({ ...(ctx || {}), ...(typeof obj === 'string' ? {} : obj) }, typeof obj === 'string' ? obj : msg);
  },
  error(obj, msg) {
    const ctx = correlationStore.getStore();
    baseLogger.error({ ...(ctx || {}), ...(typeof obj === 'string' ? {} : obj) }, typeof obj === 'string' ? obj : msg);
  }
};

module.exports = { logger, correlationStore };
