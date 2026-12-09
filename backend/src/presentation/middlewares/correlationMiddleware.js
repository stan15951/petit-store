const crypto = require('crypto');
const { correlationStore, logger } = require('../../infrastructure/observability/logger');

/**
 * Middleware de observabilidad: asigna X-Correlation-Id y registra cada petición HTTP.
 */
function correlationMiddleware(req, res, next) {
  const correlationId = req.headers['x-correlation-id'] || crypto.randomUUID();
  res.setHeader('X-Correlation-Id', correlationId);
  const start = Date.now();

  correlationStore.run({ correlationId }, () => {
    res.on('finish', () => {
      logger.info(
        {
          method: req.method,
          path: req.originalUrl,
          statusCode: res.statusCode,
          durationMs: Date.now() - start
        },
        'HTTP request completed'
      );
    });
    next();
  });
}

module.exports = { correlationMiddleware };
