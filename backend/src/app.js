const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const swaggerUi = require('swagger-ui-express');

const { buildContainer } = require('./container');
const { correlationMiddleware } = require('./presentation/middlewares/correlationMiddleware');
const { errorHandler } = require('./presentation/middlewares/errorHandler');
const { createApiRouter } = require('./presentation/routes/apiRoutes');
const { openApiSpec } = require('./presentation/docs/swagger');

function createApp(overrides = {}) {
  const app = express();
  const container = buildContainer(overrides);

  // Seguridad HTTP OWASP (CSP desactivada para permitir Vue 3 CDN y Google Fonts en frontend)
  app.use(helmet({ contentSecurityPolicy: false }));

  // CORS controlado por variable de entorno en producción
  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    : true;
  app.use(cors({ origin: allowedOrigins }));

  app.use(express.json({ limit: '100kb' }));
  app.use(correlationMiddleware);

  // Rate Limiting para proteger la API contra abuso (Sem. 10)
  if (process.env.NODE_ENV !== 'test') {
    app.use('/api', rateLimit({
      windowMs: 60 * 1000,
      max: Number(process.env.RATE_LIMIT_MAX) || 120,
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Demasiadas solicitudes. Intenta nuevamente en un minuto.'
      }
    }));
  }

  // Documentación viva OpenAPI / Swagger UI (Sem. 9)
  app.get('/api-docs.json', (_req, res) => res.json(openApiSpec));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // Rutas principales
  app.use('/', createApiRouter(container));

  // Servir Frontend estático
  app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

  // Manejo centralizado de excepciones
  app.use(errorHandler);

  return { app, container };
}

module.exports = { createApp };
