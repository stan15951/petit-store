const { Peluche } = require('../../src/domain/entities/Peluche');
const { DescuentoFactory, SinDescuentoStrategy, DescuentoPorcentajeStrategy } = require('../../src/domain/strategies/DescuentoStrategy');
const { PedidoBuilder } = require('../../src/domain/builders/PedidoBuilder');
const { ValidationError, ConflictError } = require('../../src/domain/errors/DomainError');

describe('Dominio - Estrategias de descuento, Entidades y Builder', () => {
  test('DescuentoFactory selecciona SinDescuentoStrategy cuando descuento es 0', () => {
    const strategy = DescuentoFactory.crear(0);
    expect(strategy).toBeInstanceOf(SinDescuentoStrategy);
    expect(strategy.calcular(45)).toBe(45);
  });

  test('DescuentoFactory aplica porcentaje correctamente', () => {
    const strategy = DescuentoFactory.crear(10);
    expect(strategy).toBeInstanceOf(DescuentoPorcentajeStrategy);
    expect(strategy.calcular(45)).toBe(40.5);
  });

  test('Peluche valida invariantes de categoría y precio', () => {
    expect(() => new Peluche({ id: 1, nombre: 'Test', categoria: 'Invalida', precio: 10, stock: 1 }))
      .toThrow(ValidationError);
    expect(() => new Peluche({ id: 1, nombre: 'Test', categoria: 'Peluches', precio: -5, stock: 1 }))
      .toThrow(ValidationError);
  });

  test('PedidoBuilder construye pedido válido con mensaje WhatsApp', () => {
    const oso = new Peluche({
      id: 1,
      nombre: 'Oso Clásico Marrón',
      categoria: 'Peluches',
      precio: 45,
      descuento: 10,
      stock: 15
    });

    const pedido = new PedidoBuilder()
      .conId('PED-1')
      .paraCliente('Erik Ayala', '999111222')
      .agregarItem(oso, 2)
      .build();

    expect(pedido.id).toBe('PED-1');
    expect(pedido.total).toBe(81);
    expect(pedido.mensajeWhatsApp).toContain('Oso Clásico Marrón x2');
    expect(pedido.mensajeWhatsApp).toContain('Total: S/ 81.00');
  });

  test('PedidoBuilder rechaza producto agotado o con precio 0', () => {
    const agotado = new Peluche({
      id: 5,
      nombre: 'Peluche Nuevo 1',
      categoria: 'Peluches',
      precio: 0,
      stock: 0
    });

    expect(() => new PedidoBuilder().agregarItem(agotado, 1)).toThrow(ConflictError);
  });
});
