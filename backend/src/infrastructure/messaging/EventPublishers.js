const amqp = require('amqplib');
const { EventPublisher } = require('../../domain/ports/Repositories');
const { logger } = require('../observability/logger');

const EXCHANGE_NAME = 'kusi.eventos';
const QUEUE_PEDIDOS = 'kusi.pedidos.creados';

/**
 * Publicador en memoria para entorno local sin broker externo y pruebas unitarias.
 */
class InMemoryEventPublisher extends EventPublisher {
  constructor() {
    super();
    this.eventos = [];
    this.consumidores = [];
  }

  registrarConsumidor(handler) {
    this.consumidores.push(handler);
  }

  async publicar(evento, payload) {
    const mensaje = { evento, payload, timestamp: new Date().toISOString() };
    this.eventos.push(mensaje);
    logger.info({ evento, payload }, 'Evento de dominio publicado (InMemory)');
    for (const handler of this.consumidores) {
      await handler(mensaje);
    }
  }

  async verificarSalud() {
    return { ok: true, broker: 'in-memory', eventosPublicados: this.eventos.length };
  }
}

/**
 * Productor RabbitMQ para arquitectura orientada a eventos en entorno distribuido.
 */
class RabbitMqEventPublisher extends EventPublisher {
  constructor(amqpUrl, fallbackPublisher = new InMemoryEventPublisher()) {
    super();
    this.amqpUrl = amqpUrl;
    this.fallback = fallbackPublisher;
    this.connection = null;
    this.channel = null;
  }

  async conectar() {
    if (this.channel) return this.channel;
    this.connection = await amqp.connect(this.amqpUrl);
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange(EXCHANGE_NAME, 'topic', { durable: true });
    await this.channel.assertQueue(QUEUE_PEDIDOS, { durable: true });
    await this.channel.bindQueue(QUEUE_PEDIDOS, EXCHANGE_NAME, 'pedidos.*');
    return this.channel;
  }

  async publicar(evento, payload) {
    try {
      const ch = await this.conectar();
      const buffer = Buffer.from(JSON.stringify({ evento, payload, timestamp: new Date().toISOString() }));
      ch.publish(EXCHANGE_NAME, evento, buffer, { persistent: true });
      logger.info({ evento, payload }, 'Evento publicado en RabbitMQ');
    } catch (err) {
      logger.warn({ err: err.message, evento }, 'RabbitMQ no disponible, usando fallback en memoria');
      await this.fallback.publicar(evento, payload);
    }
  }

  async iniciarConsumidor(onMessage) {
    const ch = await this.conectar();
    ch.consume(QUEUE_PEDIDOS, async (msg) => {
      if (!msg) return;
      try {
        const data = JSON.parse(msg.content.toString());
        await onMessage(data);
        ch.ack(msg);
      } catch (err) {
        logger.error({ err: err.message }, 'Error procesando evento RabbitMQ');
        ch.nack(msg, false, false);
      }
    });
  }

  async verificarSalud() {
    try {
      await this.conectar();
      return { ok: true, broker: 'rabbitmq', exchange: EXCHANGE_NAME };
    } catch (err) {
      return { ok: false, broker: 'rabbitmq', fallback: true, error: err.message };
    }
  }

  async cerrar() {
    if (this.channel) await this.channel.close().catch(() => {});
    if (this.connection) await this.connection.close().catch(() => {});
    this.channel = null;
    this.connection = null;
  }
}

module.exports = {
  InMemoryEventPublisher,
  RabbitMqEventPublisher,
  EXCHANGE_NAME,
  QUEUE_PEDIDOS
};
