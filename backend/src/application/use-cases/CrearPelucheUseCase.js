const { Peluche } = require('../../domain/entities/Peluche');

/**
 * Caso de uso: Registrar un nuevo producto en el catálogo (uso administrativo protegido por JWT).
 */
class CrearPelucheUseCase {
  constructor(pelucheRepository, eventPublisher = null) {
    this.pelucheRepository = pelucheRepository;
    this.eventPublisher = eventPublisher;
  }

  async execute(payload) {
    const entidad = new Peluche({ id: 0, ...payload });
    const creado = await this.pelucheRepository.crear(entidad);

    if (this.eventPublisher) {
      await this.eventPublisher.publicar('catalogo.producto_creado', {
        id: creado.id,
        nombre: creado.nombre,
        categoria: creado.categoria,
        timestamp: new Date().toISOString()
      });
    }

    return typeof creado.toJSON === 'function' ? creado.toJSON() : creado;
  }
}

module.exports = { CrearPelucheUseCase };
