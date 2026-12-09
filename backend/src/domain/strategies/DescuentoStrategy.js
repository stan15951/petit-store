/**
 * Patrones GoF Strategy + Factory Method para cálculo de descuentos del catálogo.
 */
class DescuentoStrategy {
  calcular(precioBase) {
    return Number(precioBase) || 0;
  }
}

class SinDescuentoStrategy extends DescuentoStrategy {
  calcular(precioBase) {
    return Number((Number(precioBase) || 0).toFixed(2));
  }
}

class DescuentoPorcentajeStrategy extends DescuentoStrategy {
  constructor(porcentaje) {
    super();
    this.porcentaje = Math.min(Math.max(Number(porcentaje) || 0, 0), 100);
  }

  calcular(precioBase) {
    const base = Number(precioBase) || 0;
    const final = base - (base * this.porcentaje) / 100;
    return Number(final.toFixed(2));
  }
}

class DescuentoFactory {
  /**
   * Factory Method que selecciona la estrategia adecuada según el porcentaje.
   */
  static crear(porcentaje) {
    const valor = Number(porcentaje) || 0;
    if (valor <= 0) {
      return new SinDescuentoStrategy();
    }
    return new DescuentoPorcentajeStrategy(valor);
  }
}

module.exports = {
  DescuentoStrategy,
  SinDescuentoStrategy,
  DescuentoPorcentajeStrategy,
  DescuentoFactory
};
