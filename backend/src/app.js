const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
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

  // Seguridad HTTP OWASP con Content-Security-Policy explícita (compatible con Vue 3 CDN y Google Fonts)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", 'https://unpkg.com', "'unsafe-eval'", "'unsafe-inline'"],
          styleSrc: ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'"]
        }
      }
    })
  );

  // CORS restringido explícitamente a orígenes permitidos
  const allowedOrigins = process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
    : ['http://localhost:3000', 'http://127.0.0.1:3000'];

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origen no permitido por política CORS'));
      }
    })
  );

  app.use(express.json({ limit: '100kb' }));
  app.use(correlationMiddleware);

  // Documentación viva OpenAPI / Swagger UI (Sem. 9)
  app.get('/api-docs.json', (_req, res) => res.json(openApiSpec));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  // Rutas principales (incluyen rate limiting integrado por ruta)
  app.use('/', createApiRouter(container));

  // Servir Frontend estático
  app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));

  // Manejo centralizado de excepciones
  app.use(errorHandler);

  return { app, container };
}

module.exports = { createApp };
