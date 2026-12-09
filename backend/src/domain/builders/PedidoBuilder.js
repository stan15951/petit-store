const { Pedido } = require('../entities/Pedido');
const { ValidationError, ConflictError } = require('../errors/DomainError');

/**
 * Patrón GoF Builder para construir un Pedido validado junto con su mensaje de WhatsApp.
 */
class PedidoBuilder {
  constructor() {
    this._id = null;
    this._clienteNombre = 'Cliente Web';
    this._telefono = null;
    this._metodoPago = 'whatsapp';
    this._items = [];
  }

  conId(id) {
    this._id = id;
    return this;
  }

  paraCliente(nombre, telefono = null) {
    if (nombre && nombre.trim()) {
      this._clienteNombre = nombre.trim();
    }
    this._telefono = telefono;
    return this;
  }

  conMetodoPago(metodoPago = 'whatsapp') {
    if (metodoPago && typeof metodoPago === 'string') {
      this._metodoPago = metodoPago;
    }
    return this;
  }

  agregarItem(peluche, cantidad) {
    const qty = Number(cantidad);
    if (!Number.isInteger(qty) || qty <= 0) {
      throw new ValidationError('La cantidad por ítem debe ser un entero mayor a 0.');
    }
    if (peluche.precio <= 0 || peluche.stock <= 0) {
      throw new ConflictError(`El producto "${peluche.nombre}" no está disponible para la venta.`);
    }
    if (!peluche.estaDisponible(qty)) {
      throw new ConflictError(`Stock insuficiente para "${peluche.nombre}". Disponible: ${peluche.stock}.`);
    }

    const precioUnitario = peluche.obtenerPrecioFinal();
    const subtotal = Number((precioUnitario * qty).toFixed(2));

    this._items.push({
      pelucheId: peluche.id,
      nombre: peluche.nombre,
      cantidad: qty,
      precioUnitario,
      subtotal
    });
    return this;
  }

  build() {
    if (this._items.length === 0) {
      throw new ValidationError('El pedido debe contener al menos un producto válido.');
    }

    const total = this._items.reduce((acc, item) => acc + item.subtotal, 0);
    const lineasDetalle = this._items.map(
      (item) => `- ${item.nombre} x${item.cantidad} — S/ ${item.precioUnitario.toFixed(2)} c/u`
    );

    const etiquetasMetodo = {
      yape: 'Yape',
      plin: 'Plin',
      transferencia: 'Transferencia Bancaria',
      whatsapp: 'Coordinar por WhatsApp'
    };
    const etiquetaPago = etiquetasMetodo[this._metodoPago] || this._metodoPago;

    const mensajeWhatsApp = [
      '¡Hola! Quiero hacer un pedido desde Tienda de Peluches y Regalos:',
      '',
      'Detalle de mi pedido:',
      ...lineasDetalle,
      '',
      `Total: S/ ${total.toFixed(2)}`,
      `Método de pago: ${etiquetaPago}`
    ].join('\n');

    return new Pedido({
      id: this._id || `PED-${Date.now()}`,
      clienteNombre: this._clienteNombre,
      telefono: this._telefono,
      items: this._items,
      total,
      estado: 'REGISTRADO',
      mensajeWhatsApp
    });
  }
}

module.exports = { PedidoBuilder };
