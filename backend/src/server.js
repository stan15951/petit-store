const { createApp } = require('./app');
const { logger } = require('./infrastructure/observability/logger');

const PORT = Number(process.env.PORT) || 3000;
const { app, container } = createApp();

async function iniciarConsumidorConReintento(reintentos = 5, esperaMs = 2000) {
  if (typeof container.eventPublisher.iniciarConsumidor !== 'function') return;

  for (let intento = 1; intento <= reintentos; intento++) {
    try {
      await container.eventPublisher.iniciarConsumidor(async (mensaje) => {
        logger.info({ evento: mensaje.evento, payload: mensaje.payload }, 'Consumidor RabbitMQ procesó evento');
      });
      logger.info('Consumidor RabbitMQ conectado y escuchando eventos');
      return;
    } catch (err) {
      logger.warn({ intento, err: err.message }, 'Esperando puerto AMQP de RabbitMQ...');
      if (intento < reintentos) {
        await new Promise((resolve) => setTimeout(resolve, esperaMs));
      }
    }
  }
  logger.warn('Consumidor RabbitMQ no disponible tras reintentos (fallback en memoria activo)');
}

iniciarConsumidorConReintento();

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
