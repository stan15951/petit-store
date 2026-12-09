const express = require('express');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const { authenticateJwt, requireRole, getJwtSecret } = require('../middlewares/authMiddleware');
const {
  validateBody,
  pelucheCreateSchema,
  pedidoCreateSchema,
  loginSchema
} = require('../middlewares/validationMiddleware');
const { UnauthorizedError } = require('../../domain/errors/DomainError');
const { withSpan } = require('../../infrastructure/observability/telemetry');

function createApiRouter({ catalogoFacade, pelucheRepository, eventPublisher }) {
  const router = express.Router();

  // Rate limiting explícito sobre rutas API y rutas protegidas (Sem. 10 / CodeQL)
  const readLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 10000 : (Number(process.env.RATE_LIMIT_READ_MAX) || 3000),
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Demasiadas consultas al catálogo. Intenta nuevamente en un minuto.'
    }
  });

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 10000 : (Number(process.env.RATE_LIMIT_MAX) || 120),
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Demasiadas solicitudes. Intenta nuevamente en un minuto.'
    }
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'test' ? 1000 : 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Demasiados intentos de acceso. Intenta más tarde.'
    }
  });

  // ---- Health Checks (Observabilidad Sem. 12) ----
  router.get('/health', (_req, res) => {
    res.json({
      status: 'UP',
      service: 'kusi-petit-store-api',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
  });

  router.get('/health/ready', async (_req, res, next) => {
    try {
      const [repoHealth, brokerHealth] = await Promise.all([
        pelucheRepository.verificarSalud(),
        eventPublisher.verificarSalud()
      ]);
      const ready = Boolean(repoHealth.ok);
      res.status(ready ? 200 : 503).json({
        status: ready ? 'READY' : 'DEGRADED',
        dependencies: {
          repository: repoHealth,
          messaging: brokerHealth
        }
      });
    } catch (err) {
      next(err);
    }
  });

  // ---- Autenticación JWT (Sem. 9) ----
  router.post('/api/auth/login', authLimiter, validateBody(loginSchema), (req, res, next) => {
    const adminUser = process.env.ADMIN_USER || 'admin';
    const adminPass = process.env.ADMIN_PASS || 'kusi2026';

    if (req.body.username !== adminUser || req.body.password !== adminPass) {
      return next(new UnauthorizedError('Usuario o contraseña incorrectos.'));
    }

    const token = jwt.sign(
      { sub: req.body.username, role: 'admin' },
      getJwtSecret(),
      { expiresIn: '2h' }
    );

    return res.json({
      success: true,
      token,
      tokenType: 'Bearer',
      expiresIn: 7200
    });
  });

  // ---- Catálogo (Público lectura + Admin escritura) ----
  router.get('/api/peluches', readLimiter, async (req, res, next) => {
    try {
      const { categoria, conDescuento } = req.query;
      const data = await withSpan('Catalogo.ListarPeluches', { categoria: categoria || 'todas' }, () =>
        catalogoFacade.listarPeluches({ categoria, conDescuento })
      );
      res.json({ success: true, total: data.length, data });
    } catch (err) {
      next(err);
    }
  });

  router.get('/api/peluches/:id', readLimiter, async (req, res, next) => {
    try {
      const data = await withSpan('Catalogo.ObtenerPorId', { id: req.params.id }, () =>
        catalogoFacade.obtenerPeluchePorId(req.params.id)
      );
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/api/peluches',
    apiLimiter,
    authenticateJwt,
    requireRole('admin'),
    validateBody(pelucheCreateSchema),
    async (req, res, next) => {
      try {
        const data = await withSpan('Catalogo.CrearPeluche', { categoria: req.body.categoria }, () =>
          catalogoFacade.crearPeluche(req.body)
        );
        res.status(201).json({ success: true, data });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/api/categorias', readLimiter, async (_req, res, next) => {
    try {
      const data = await catalogoFacade.listarCategorias();
      res.json({ success: true, data });
    } catch (err) {
      next(err);
    }
  });

  // ---- Pedidos + Eventos asíncronos (Sem. 11) ----
  router.post('/api/pedidos', apiLimiter, validateBody(pedidoCreateSchema), async (req, res, next) => {
    try {
      const pedido = await withSpan('Pedidos.RegistrarPedido', { itemsCount: req.body.items.length }, () =>
        catalogoFacade.registrarPedido(req.body)
      );
      res.status(201).json({ success: true, data: pedido });
    } catch (err) {
      next(err);
    }
  });

  router.get('/api/pedidos', apiLimiter, authenticateJwt, requireRole('admin'), async (_req, res, next) => {
    try {
      const data = await catalogoFacade.listarPedidos();
      res.json({ success: true, total: data.length, data });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createApiRouter };
