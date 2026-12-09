const { PelucheRepository, PedidoRepository } = require('../../domain/ports/Repositories');
const { Peluche } = require('../../domain/entities/Peluche');
const { ResiliencePolicy } = require('../resilience/ResiliencePolicy');

/**
 * Patrón GoF Adapter: Adapta PostgreSQL (pg.Pool) al puerto PelucheRepository
 * protegido con políticas de resiliencia (Timeout, Retry y Circuit Breaker).
 */
class PostgresPelucheRepository extends PelucheRepository {
  constructor(pool, fallbackRepository = null) {
    super();
    this.pool = pool;
    this.resilience = new ResiliencePolicy({
      name: 'postgres-peluches',
      timeoutMs: 3000,
      retries: 1,
      fallbackFn: fallbackRepository
        ? () => fallbackRepository.obtenerTodos()
        : null
    });
  }

  _mapRow(row) {
    return new Peluche({
      id: row.id,
      nombre: row.nombre,
      categoria: row.categoria,
      descripcion: row.descripcion || '',
      precio: Number(row.precio),
      descuento: Number(row.descuento),
      dimensiones: row.dimensiones || { alto: '0', ancho: '0', profundidad: '0' },
      imagen: row.imagen || '',
      stock: Number(row.stock)
    });
  }

  async obtenerTodos() {
    return this.resilience.execute(async () => {
      const { rows } = await this.pool.query('SELECT * FROM peluches ORDER BY id ASC');
      return rows.map((r) => this._mapRow(r));
    });
  }

  async obtenerPorId(id) {
    const { rows } = await this.pool.query('SELECT * FROM peluches WHERE id = $1', [Number(id)]);
    return rows[0] ? this._mapRow(rows[0]) : null;
  }

  async crear(pelucheData) {
    const { rows } = await this.pool.query(
      `INSERT INTO peluches (nombre, categoria, descripcion, precio, descuento, dimensiones, imagen, stock)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8)
       RETURNING *`,
      [
        pelucheData.nombre,
        pelucheData.categoria,
        pelucheData.descripcion || '',
        pelucheData.precio,
        pelucheData.descuento,
        JSON.stringify(pelucheData.dimensiones || { alto: '0', ancho: '0', profundidad: '0' }),
        pelucheData.imagen || '',
        pelucheData.stock
      ]
    );
    return this._mapRow(rows[0]);
  }

  async verificarSalud() {
    try {
      await this.pool.query('SELECT 1');
      return { ok: true, adapter: 'postgres', breaker: this.resilience.estado() };
    } catch (err) {
      return { ok: false, adapter: 'postgres', error: err.message };
    }
  }
}

class PostgresPedidoRepository extends PedidoRepository {
  constructor(pool) {
    super();
    this.pool = pool;
  }

  async guardar(pedido) {
    await this.pool.query(
      `INSERT INTO pedidos (id, cliente_nombre, telefono, items, total, estado, mensaje_whatsapp, fecha_creacion)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8)`,
      [
        pedido.id,
        pedido.clienteNombre,
        pedido.telefono,
        JSON.stringify(pedido.items),
        pedido.total,
        pedido.estado,
        pedido.mensajeWhatsApp,
        pedido.fechaCreacion
      ]
    );
    return pedido;
  }

  async listarTodos() {
    const { rows } = await this.pool.query('SELECT * FROM pedidos ORDER BY fecha_creacion DESC');
    return rows;
  }
}

module.exports = { PostgresPelucheRepository, PostgresPedidoRepository };
