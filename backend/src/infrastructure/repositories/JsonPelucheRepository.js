const fs = require('fs');
const path = require('path');
const { PelucheRepository, PedidoRepository } = require('../../domain/ports/Repositories');
const { Peluche } = require('../../domain/entities/Peluche');
const { logger } = require('../observability/logger');

/**
 * Patrón GoF Adapter: Adapta el archivo JSON plano a la interfaz PelucheRepository.
 */
class JsonPelucheRepository extends PelucheRepository {
  constructor(dataFile = path.join(__dirname, '..', '..', '..', 'data', 'peluches.json')) {
    super();
    this.dataFile = dataFile;
  }

  _leerArchivo() {
    try {
      const raw = fs.readFileSync(this.dataFile, 'utf-8');
      return JSON.parse(raw);
    } catch (error) {
      logger.error({ err: error.message, dataFile: this.dataFile }, 'Error leyendo archivo de peluches');
      return [];
    }
  }

  async obtenerTodos() {
    const datos = this._leerArchivo();
    return datos.map((item) => new Peluche(item));
  }

  async obtenerPorId(id) {
    const datos = this._leerArchivo();
    const encontrado = datos.find((p) => Number(p.id) === Number(id));
    return encontrado ? new Peluche(encontrado) : null;
  }

  async crear(pelucheData) {
    const datos = this._leerArchivo();
    const maxId = datos.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
    const nuevo = new Peluche({ ...pelucheData, id: maxId + 1 });
    const registro = {
      id: nuevo.id,
      nombre: nuevo.nombre,
      categoria: nuevo.categoria,
      descripcion: nuevo.descripcion,
      precio: nuevo.precio,
      descuento: nuevo.descuento,
      dimensiones: nuevo.dimensiones,
      imagen: nuevo.imagen,
      stock: nuevo.stock
    };
    datos.push(registro);
    fs.writeFileSync(this.dataFile, JSON.stringify(datos, null, 2), 'utf-8');
    return nuevo;
  }

  async verificarSalud() {
    const existe = fs.existsSync(this.dataFile);
    return { ok: existe, adapter: 'json', fuente: path.basename(this.dataFile) };
  }
}

class InMemoryPedidoRepository extends PedidoRepository {
  constructor() {
    super();
    this.pedidos = [];
  }

  async guardar(pedido) {
    this.pedidos.push(pedido);
    return pedido;
  }

  async listarTodos() {
    return [...this.pedidos];
  }
}

module.exports = { JsonPelucheRepository, InMemoryPedidoRepository };
