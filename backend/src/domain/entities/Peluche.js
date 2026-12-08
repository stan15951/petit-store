const { ValidationError } = require('../errors/DomainError');
const { DescuentoFactory } = require('../strategies/DescuentoStrategy');

const SECCIONES_VALIDAS = ['Peluches', 'Regalos', 'Navidad'];

/**
 * Entidad de dominio Peluche (reglas de negocio puras, independientes de Express/BD).
 */
class Peluche {
  constructor({
    id,
    nombre,
    categoria,
    descripcion = '',
    precio = 0,
    descuento = 0,
    dimensiones = { alto: '0', ancho: '0', profundidad: '0' },
    imagen = '',
    stock = 0
  }) {
    if (!nombre || typeof nombre !== 'string') {
      throw new ValidationError('El nombre del producto es obligatorio.');
    }
    if (!SECCIONES_VALIDAS.includes(categoria)) {
      throw new ValidationError(`Categoría inválida: ${categoria}`);
    }
    if (Number(precio) < 0) {
      throw new ValidationError('El precio no puede ser negativo.');
    }
    if (Number(descuento) < 0 || Number(descuento) > 100) {
      throw new ValidationError('El descuento debe estar entre 0 y 100.');
    }
    if (Number(stock) < 0) {
      throw new ValidationError('El stock no puede ser negativo.');
    }

    this.id = Number(id);
    this.nombre = nombre.trim();
    this.categoria = categoria;
    this.descripcion = descripcion;
    this.precio = Number(precio);
    this.descuento = Number(descuento);
    this.dimensiones = dimensiones || { alto: '0', ancho: '0', profundidad: '0' };
    this.imagen = imagen;
    this.stock = Number(stock);
  }

  obtenerPrecioFinal() {
    const strategy = DescuentoFactory.crear(this.descuento);
    return strategy.calcular(this.precio);
  }

  estaDisponible(cantidad = 1) {
    return this.stock >= cantidad && this.precio > 0;
  }

  toJSON() {
    return {
      id: this.id,
      nombre: this.nombre,
      categoria: this.categoria,
      descripcion: this.descripcion,
      precio: this.precio,
      descuento: this.descuento,
      precioFinal: this.obtenerPrecioFinal(),
      dimensiones: this.dimensiones,
      imagen: this.imagen,
      stock: this.stock
    };
  }
}

module.exports = { Peluche, SECCIONES_VALIDAS };
