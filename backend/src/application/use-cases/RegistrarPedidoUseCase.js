const { PedidoBuilder } = require('../../domain/builders/PedidoBuilder');
const { NotFoundError, ValidationError } = require('../../domain/errors/DomainError');

/**
 * Caso de uso: Construir, validar, persistir y publicar evento de un Pedido (Peluches -> WhatsApp/API).
 */
class RegistrarPedidoUseCase {
  constructor(pelucheRepository, pedidoRepository, eventPublisher) {
    this.pelucheRepository = pelucheRepository;
    this.pedidoRepository = pedidoRepository;
    this.eventPublisher = eventPublisher;
  }

  async execute({ clienteNombre, telefono, metodoPago, items }) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new ValidationError('Debe incluir al menos un ítem en el pedido.');
    }

    const builder = new PedidoBuilder()
      .paraCliente(clienteNombre, telefono)
      .conMetodoPago(metodoPago);

    for (const item of items) {
      const peluche = await this.pelucheRepository.obtenerPorId(Number(item.pelucheId));
      if (!peluche) {
        throw new NotFoundError(`Producto con id ${item.pelucheId} no existe.`);
      }
      builder.agregarItem(peluche, item.cantidad);
    }

    const pedido = builder.build();
    const pedidoGuardado = await this.pedidoRepository.guardar(pedido);

    await this.eventPublisher.publicar('pedidos.pedido_creado', {
      pedidoId: pedidoGuardado.id,
      clienteNombre: pedidoGuardado.clienteNombre,
      total: pedidoGuardado.total,
      cantidadItems: pedidoGuardado.items.length,
      fechaCreacion: pedidoGuardado.fechaCreacion
    });

    return pedidoGuardado;
  }
}

module.exports = { RegistrarPedidoUseCase };
