const { PelucheRepository } = require('../../domain/ports/Repositories');

/**
 * Patrón GoF Decorator: Añade caché en memoria con TTL e invalidación
 * sobre cualquier implementación de PelucheRepository (JSON o PostgreSQL).
 */
class CachedPelucheRepositoryDecorator extends PelucheRepository {
  constructor(innerRepository, ttlMs = 15000) {
    super();
    this.inner = innerRepository;
    this.ttlMs = ttlMs;
    this.cacheTodos = null;
    this.cacheExpiraEn = 0;
  }

  async obtenerTodos() {
    const ahora = Date.now();
    if (this.cacheTodos && ahora < this.cacheExpiraEn) {
      return this.cacheTodos;
    }
    const resultado = await this.inner.obtenerTodos();
    this.cacheTodos = resultado;
    this.cacheExpiraEn = ahora + this.ttlMs;
    return resultado;
  }

  async obtenerPorId(id) {
    return this.inner.obtenerPorId(id);
  }

  async crear(pelucheData) {
    const creado = await this.inner.crear(pelucheData);
    this.invalidarCache();
    return creado;
  }

  invalidarCache() {
    this.cacheTodos = null;
    this.cacheExpiraEn = 0;
  }

  verificarSalud() {
    return this.inner.verificarSalud();
  }
}

module.exports = { CachedPelucheRepositoryDecorator };
