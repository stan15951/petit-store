/**
 * Jerarquía de errores de dominio para manejo centralizado de excepciones (IS-388).
 */
class DomainError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

class ValidationError extends DomainError {
  constructor(message, details = null) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

class NotFoundError extends DomainError {
  constructor(message) {
    super(message, 404, 'NOT_FOUND');
  }
}

class UnauthorizedError extends DomainError {
  constructor(message = 'Token de autenticación requerido o inválido.') {
    super(message, 401, 'UNAUTHORIZED');
  }
}

class ForbiddenError extends DomainError {
  constructor(message = 'No tienes permisos suficientes para esta operación.') {
    super(message, 403, 'FORBIDDEN');
  }
}

class ConflictError extends DomainError {
  constructor(message) {
    super(message, 409, 'CONFLICT');
  }
}

module.exports = {
  DomainError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError
};
