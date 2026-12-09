const jwt = require('jsonwebtoken');
const { UnauthorizedError, ForbiddenError } = require('../../domain/errors/DomainError');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'kusi-dev-secret-cambiar-en-produccion';
}

/**
 * Middleware de autenticación JWT.
 */
function authenticateJwt(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Falta encabezado Authorization Bearer.'));
  }

  const token = authHeader.slice(7).trim();
  try {
    req.user = jwt.verify(token, getJwtSecret());
    return next();
  } catch {
    return next(new UnauthorizedError('Token JWT inválido o expirado.'));
  }
}

/**
 * Control de acceso basado en roles (RBAC).
 */
function requireRole(...rolesPermitidos) {
  return (req, _res, next) => {
    if (!req.user || !rolesPermitidos.includes(req.user.role)) {
      return next(new ForbiddenError('Rol sin autorización para esta operación.'));
    }
    return next();
  };
}

module.exports = { authenticateJwt, requireRole, getJwtSecret };
