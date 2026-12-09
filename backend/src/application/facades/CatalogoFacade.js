/**
 * Patrón GoF Facade: Unifica el acceso de la capa de presentación a los casos de uso.
 */
class CatalogoFacade {
  constructor({
    listarPeluchesUseCase,
    obtenerPeluchePorIdUseCase,
    listarCategoriasUseCase,
    crearPelucheUseCase,
    registrarPedidoUseCase,
    pedidoRepository
  }) {
    this.listarPeluchesUseCase = listarPeluchesUseCase;
    this.obtenerPeluchePorIdUseCase = obtenerPeluchePorIdUseCase;
    this.listarCategoriasUseCase = listarCategoriasUseCase;
    this.crearPelucheUseCase = crearPelucheUseCase;
    this.registrarPedidoUseCase = registrarPedidoUseCase;
    this.pedidoRepository = pedidoRepository;
  }

  listarPeluches(filtros) {
    return this.listarPeluchesUseCase.execute(filtros);
  }

  obtenerPeluchePorId(id) {
    return this.obtenerPeluchePorIdUseCase.execute(id);
  }

  listarCategorias() {
    return this.listarCategoriasUseCase.execute();
  }

  crearPeluche(datos) {
    return this.crearPelucheUseCase.execute(datos);
  }

  registrarPedido(datos) {
    return this.registrarPedidoUseCase.execute(datos);
  }

  listarPedidos() {
    return this.pedidoRepository.listarTodos();
  }
}

module.exports = { CatalogoFacade };
