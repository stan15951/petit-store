const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Kusi — API REST de Catálogo Virtual de Peluches y Regalos',
    version: '2.0.0',
    description:
      'API documentada bajo OpenAPI 3.0 para el curso Construcción y Evolución de Software (IS-388 - UNSCH). Incluye Arquitectura Limpia, Patrones GoF, JWT, validación Zod, políticas de resiliencia, observabilidad y mensajería.'
  },
  servers: [
    { url: '/', description: 'Servidor actual' }
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    }
  },
  paths: {
    '/health': {
      get: {
        tags: ['Observabilidad'],
        summary: 'Verifica estado vivo del servicio (Liveness)',
        responses: {
          200: { description: 'Servicio operativo' }
        }
      }
    },
    '/health/ready': {
      get: {
        tags: ['Observabilidad'],
        summary: 'Verifica estado de dependencias (Repositorio y Broker)',
        responses: {
          200: { description: 'Dependencias listas' },
          503: { description: 'Alguna dependencia no está disponible' }
        }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Obtiene token JWT para operaciones administrativas',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['username', 'password'],
                properties: {
                  username: { type: 'string', example: 'admin' },
                  password: { type: 'string', example: 'kusi2026' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Token JWT emitido' },
          401: { description: 'Credenciales inválidas' }
        }
      }
    },
    '/api/peluches': {
      get: {
        tags: ['Catálogo'],
        summary: 'Lista productos del catálogo con filtros opcionales',
        parameters: [
          { name: 'categoria', in: 'query', schema: { type: 'string', enum: ['Peluches', 'Regalos', 'Navidad'] } },
          { name: 'conDescuento', in: 'query', schema: { type: 'boolean' } }
        ],
        responses: {
          200: { description: 'Lista de productos' }
        }
      },
      post: {
        tags: ['Catálogo (Admin)'],
        summary: 'Crea un nuevo producto (requiere rol admin)',
        security: [{ BearerAuth: [] }],
        responses: {
          201: { description: 'Producto creado' },
          400: { description: 'Error de validación' },
          401: { description: 'No autenticado' },
          403: { description: 'Sin permiso' }
        }
      }
    },
    '/api/peluches/{id}': {
      get: {
        tags: ['Catálogo'],
        summary: 'Obtiene un peluche por ID',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'integer' } }
        ],
        responses: {
          200: { description: 'Producto encontrado' },
          400: { description: 'ID inválido' },
          404: { description: 'Producto no encontrado' }
        }
      }
    },
    '/api/categorias': {
      get: {
        tags: ['Catálogo'],
        summary: 'Lista categorías con productos en orden comercial fijo',
        responses: {
          200: { description: 'Lista de categorías' }
        }
      }
    },
    '/api/pedidos': {
      post: {
        tags: ['Pedidos'],
        summary: 'Registra un pedido validado, genera mensaje WhatsApp y publica evento asíncrono',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['items'],
                properties: {
                  clienteNombre: { type: 'string', example: 'Ana Pérez' },
                  telefono: { type: 'string', example: '999111222' },
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        pelucheId: { type: 'integer', example: 1 },
                        cantidad: { type: 'integer', example: 2 }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Pedido registrado y evento publicado' },
          400: { description: 'Datos inválidos' },
          409: { description: 'Stock insuficiente o producto agotado' }
        }
      },
      get: {
        tags: ['Pedidos (Admin)'],
        summary: 'Lista pedidos registrados (requiere rol admin)',
        security: [{ BearerAuth: [] }],
        responses: {
          200: { description: 'Lista de pedidos' },
          401: { description: 'No autenticado' }
        }
      }
    }
  }
};

module.exports = { openApiSpec };
