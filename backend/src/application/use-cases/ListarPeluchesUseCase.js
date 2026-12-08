/**
 * Caso de uso: Listar productos del catálogo con filtros opcionales.
 */
class ListarPeluchesUseCase {
  constructor(pelucheRepository) {
    this.pelucheRepository = pelucheRepository;
  }

  async execute({ categoria, conDescuento } = {}) {
    let peluches = await this.pelucheRepository.obtenerTodos();

    if (categoria && categoria.toLowerCase() !== 'todas') {
      const target = categoria.toLowerCase();
      peluches = peluches.filter((p) => p.categoria.toLowerCase() === target);
    }

    if (conDescuento === true || conDescuento === 'true') {
      peluches = peluches.filter((p) => p.descuento > 0);
    }

    return peluches.map((p) => (typeof p.toJSON === 'function' ? p.toJSON() : p));
  }
}

module.exports = { ListarPeluchesUseCase };
