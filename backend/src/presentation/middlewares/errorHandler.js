const { DomainError } = require('../../domain/errors/DomainError');
const { logger } = require('../../infrastructure/observability/logger');

/**
 * Middleware global centralizado de manejo de excepciones (OWASP API Security).
 */
function errorHandler(err, req, res, _next) {
  const correlationId = res.getHeader('X-Correlation-Id') || null;

  if (err instanceof DomainError) {
    logger.warn({ code: err.code, statusCode: err.statusCode, message: err.message }, 'Error controlado de dominio');
    return res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
      correlationId
    });
  }

  logger.error({ err: err.message, stack: err.stack }, 'Error interno no controlado');
  return res.status(500).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'Ocurrió un error interno en el servidor.',
    correlationId
  });
}

module.exports = { errorHandler };
