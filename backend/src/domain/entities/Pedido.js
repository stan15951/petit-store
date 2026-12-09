/**
 * Entidad de dominio Pedido.
 */
class Pedido {
  constructor({ id, clienteNombre = 'Cliente Web', telefono = null, items = [], total = 0, estado = 'REGISTRADO', mensajeWhatsApp = '', fechaCreacion = new Date().toISOString() }) {
    this.id = id;
    this.clienteNombre = clienteNombre;
    this.telefono = telefono;
    this.items = items;
    this.total = Number(Number(total).toFixed(2));
    this.estado = estado;
    this.mensajeWhatsApp = mensajeWhatsApp;
    this.fechaCreacion = fechaCreacion;
  }
}

module.exports = { Pedido };
