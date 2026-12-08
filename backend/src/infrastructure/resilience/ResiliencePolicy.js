const CircuitBreaker = require('opossum');
const { logger } = require('../observability/logger');

/**
 * Políticas de Resiliencia y Tolerancia a Fallos (Timeout, Retry y Circuit Breaker).
 */
class ResiliencePolicy {
  constructor({
    timeoutMs = 3000,
    retries = 2,
    retryDelayMs = 150,
    errorThresholdPercentage = 50,
    resetTimeoutMs = 10000,
    fallbackFn = null,
    name = 'default-policy'
  } = {}) {
    this.retries = retries;
    this.retryDelayMs = retryDelayMs;
    this.name = name;

    this.breaker = new CircuitBreaker(
      async (action) => this._executeWithRetry(action),
      {
        timeout: timeoutMs,
        errorThresholdPercentage,
        resetTimeout: resetTimeoutMs,
        name
      }
    );

    if (fallbackFn) {
      this.breaker.fallback(fallbackFn);
    }

    this.breaker.on('open', () => logger.warn({ policy: this.name }, 'Circuit Breaker ABIERTO por fallos repetidos'));
    this.breaker.on('halfOpen', () => logger.info({ policy: this.name }, 'Circuit Breaker SEMI-ABIERTO probando recuperación'));
    this.breaker.on('close', () => logger.info({ policy: this.name }, 'Circuit Breaker CERRADO (servicio recuperado)'));
  }

  async _executeWithRetry(action) {
    let lastError;
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        return await action();
      } catch (err) {
        lastError = err;
        if (attempt < this.retries) {
          const wait = this.retryDelayMs * (attempt + 1);
          await new Promise((resolve) => setTimeout(resolve, wait));
        }
      }
    }
    throw lastError;
  }

  execute(action) {
    return this.breaker.fire(action);
  }

  estado() {
    return {
      name: this.name,
      opened: this.breaker.opened,
      halfOpen: this.breaker.halfOpen,
      closed: this.breaker.closed
    };
  }
}

module.exports = { ResiliencePolicy };
