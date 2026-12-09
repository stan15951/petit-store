const { z } = require('zod');
const { ValidationError } = require('../../domain/errors/DomainError');

const pelucheCreateSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  categoria: z.enum(['Peluches', 'Regalos', 'Navidad']),
  descripcion: z.string().max(400).optional().default(''),
  precio: z.number().nonnegative(),
  descuento: z.number().min(0).max(100).optional().default(0),
  dimensiones: z.object({
    alto: z.string(),
    ancho: z.string(),
    profundidad: z.string()
  }).optional(),
  imagen: z.string().max(500).optional().default(''),
  stock: z.number().int().nonnegative()
});

const pedidoCreateSchema = z.object({
  clienteNombre: z.string().trim().min(2).max(100).optional().default('Cliente Web'),
  telefono: z.string().trim().max(20).optional().nullable(),
  metodoPago: z.enum(['yape', 'plin', 'transferencia', 'whatsapp']).optional().default('whatsapp'),
  items: z.array(
    z.object({
      pelucheId: z.number().int().positive(),
      cantidad: z.number().int().min(1).max(50)
    })
  ).min(1, 'El pedido debe tener al menos un producto.')
});

const loginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1)
});

function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((i) => ({
        campo: i.path.join('.'),
        mensaje: i.message
      }));
      return next(new ValidationError('Datos de entrada inválidos.', details));
    }
    req.body = parsed.data;
    return next();
  };
}

module.exports = {
  pelucheCreateSchema,
  pedidoCreateSchema,
  loginSchema,
  validateBody
};
