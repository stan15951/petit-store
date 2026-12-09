const { NotFoundError, ValidationError } = require('../../domain/errors/DomainError');

/**
 * Caso de uso: Obtener detalle de un peluche por su ID.
 */
class ObtenerPeluchePorIdUseCase {
  constructor(pelucheRepository) {
    this.pelucheRepository = pelucheRepository;
  }

  async execute(idRaw) {
    const id = Number(idRaw);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError('El identificador del peluche debe ser un entero positivo.');
    }

    const peluche = await this.pelucheRepository.obtenerPorId(id);
    if (!peluche) {
      throw new NotFoundError(`Peluche con id ${id} no encontrado.`);
    }

    return typeof peluche.toJSON === 'function' ? peluche.toJSON() : peluche;
  }
}

module.exports = { ObtenerPeluchePorIdUseCase };
