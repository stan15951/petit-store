const { createApp } = require('./app');
const { logger } = require('./infrastructure/observability/logger');

const PORT = Number(process.env.PORT) || 3000;
const { app, container } = createApp();

// Si RabbitMQ está configurado, iniciar consumidor asíncrono de pedidos
if (typeof container.eventPublisher.iniciarConsumidor === 'function') {
  container.eventPublisher.iniciarConsumidor(async (mensaje) => {
    logger.info({ evento: mensaje.evento, payload: mensaje.payload }, 'Consumidor RabbitMQ procesó evento');
  }).catch((err) => {
    logger.warn({ err: err.message }, 'Consumidor RabbitMQ en espera (fallback en memoria activo)');
  });
}

const server = app.listen(PORT, () => {
  logger.info(
    { port: PORT, docs: `/api-docs`, health: `/health` },
    'Servidor de Tienda Kusi iniciado con Arquitectura Limpia'
  );
});

process.on('SIGTERM', async () => {
  logger.info('Apagando servidor ordenadamente...');
  server.close(async () => {
    if (container.pool) await container.pool.end().catch(() => {});
    if (typeof container.eventPublisher.cerrar === 'function') {
      await container.eventPublisher.cerrar().catch(() => {});
    }
    process.exit(0);
  });
});

module.exports = { server };
