/**
 * Puertos de salida (Arquitectura Hexagonal / DIP).
 * La capa de aplicación depende únicamente de estas abstracciones.
 */
class PelucheRepository {
  async obtenerTodos() { throw new Error('Método no implementado'); }
  async obtenerPorId(_id) { throw new Error('Método no implementado'); }
  async crear(_pelucheData) { throw new Error('Método no implementado'); }
  async verificarSalud() { throw new Error('Método no implementado'); }
}

class PedidoRepository {
  async guardar(_pedido) { throw new Error('Método no implementado'); }
  async listarTodos() { throw new Error('Método no implementado'); }
}

class EventPublisher {
  async publicar(_evento, _payload) { throw new Error('Método no implementado'); }
  async verificarSalud() { throw new Error('Método no implementado'); }
}

module.exports = {
  PelucheRepository,
  PedidoRepository,
  EventPublisher
};
