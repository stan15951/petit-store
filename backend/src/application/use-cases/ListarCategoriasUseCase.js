const { SECCIONES_VALIDAS } = require('../../domain/entities/Peluche');

/**
 * Caso de uso: Listar categorías principales activas en orden comercial fijo.
 */
class ListarCategoriasUseCase {
  constructor(pelucheRepository) {
    this.pelucheRepository = pelucheRepository;
  }

  async execute() {
    const peluches = await this.pelucheRepository.obtenerTodos();
    return SECCIONES_VALIDAS.filter((seccion) =>
      peluches.some((p) => p.categoria === seccion)
    );
  }
}

module.exports = { ListarCategoriasUseCase };
