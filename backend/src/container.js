const { Pool } = require('pg');
const { JsonPelucheRepository, InMemoryPedidoRepository } = require('./infrastructure/repositories/JsonPelucheRepository');
const { PostgresPelucheRepository, PostgresPedidoRepository } = require('./infrastructure/repositories/PostgresPelucheRepository');
const { CachedPelucheRepositoryDecorator } = require('./infrastructure/repositories/CachedPelucheRepositoryDecorator');
const { InMemoryEventPublisher, RabbitMqEventPublisher } = require('./infrastructure/messaging/EventPublishers');
const { ListarPeluchesUseCase } = require('./application/use-cases/ListarPeluchesUseCase');
const { ObtenerPeluchePorIdUseCase } = require('./application/use-cases/ObtenerPeluchePorIdUseCase');
const { ListarCategoriasUseCase } = require('./application/use-cases/ListarCategoriasUseCase');
const { CrearPelucheUseCase } = require('./application/use-cases/CrearPelucheUseCase');
const { RegistrarPedidoUseCase } = require('./application/use-cases/RegistrarPedidoUseCase');
const { CatalogoFacade } = require('./application/facades/CatalogoFacade');
const { logger } = require('./infrastructure/observability/logger');

/**
 * Contenedor de Inversión de Dependencias (Composition Root).
 */
function buildContainer(overrides = {}) {
  const dbDriver = overrides.dbDriver || process.env.DB_DRIVER || 'json';
  let pool = null;

  const jsonRepo = new JsonPelucheRepository();
  let basePelucheRepo = overrides.pelucheRepository;
  let pedidoRepo = overrides.pedidoRepository;

  if (!basePelucheRepo) {
    if (dbDriver === 'postgres' && process.env.DATABASE_URL) {
      pool = new Pool({ connectionString: process.env.DATABASE_URL });
      basePelucheRepo = new PostgresPelucheRepository(pool, jsonRepo);
      pedidoRepo = pedidoRepo || new PostgresPedidoRepository(pool);
    } else {
      basePelucheRepo = jsonRepo;
      pedidoRepo = pedidoRepo || new InMemoryPedidoRepository();
    }
  } else if (!pedidoRepo) {
    pedidoRepo = new InMemoryPedidoRepository();
  }

  // Patrón Decorator: caché en memoria sobre el repositorio elegido
  const pelucheRepository = overrides.skipCache
    ? basePelucheRepo
    : new CachedPelucheRepositoryDecorator(basePelucheRepo, Number(process.env.CACHE_TTL_MS) || 15000);

  // Mensajería asíncrona: RabbitMQ en entorno distribuido o InMemory en local/tests
  const inMemoryPublisher = new InMemoryEventPublisher();
  inMemoryPublisher.registrarConsumidor(async (msg) => {
    logger.info({ evento: msg.evento, pedidoId: msg.payload?.pedidoId }, 'Consumidor procesó evento asíncrono');
  });

  const eventPublisher = overrides.eventPublisher || (
    process.env.RABBITMQ_URL
      ? new RabbitMqEventPublisher(process.env.RABBITMQ_URL, inMemoryPublisher)
      : inMemoryPublisher
  );

  const catalogoFacade = new CatalogoFacade({
    listarPeluchesUseCase: new ListarPeluchesUseCase(pelucheRepository),
    obtenerPeluchePorIdUseCase: new ObtenerPeluchePorIdUseCase(pelucheRepository),
    listarCategoriasUseCase: new ListarCategoriasUseCase(pelucheRepository),
    crearPelucheUseCase: new CrearPelucheUseCase(pelucheRepository, eventPublisher),
    registrarPedidoUseCase: new RegistrarPedidoUseCase(pelucheRepository, pedidoRepo, eventPublisher),
    pedidoRepository: pedidoRepo
  });

  return {
    catalogoFacade,
    pelucheRepository,
    pedidoRepository: pedidoRepo,
    eventPublisher,
    pool
  };
}

module.exports = { buildContainer };
