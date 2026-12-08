const { Peluche } = require('../../src/domain/entities/Peluche');
const { ListarPeluchesUseCase } = require('../../src/application/use-cases/ListarPeluchesUseCase');
const { ObtenerPeluchePorIdUseCase } = require('../../src/application/use-cases/ObtenerPeluchePorIdUseCase');
const { RegistrarPedidoUseCase } = require('../../src/application/use-cases/RegistrarPedidoUseCase');
const { CachedPelucheRepositoryDecorator } = require('../../src/infrastructure/repositories/CachedPelucheRepositoryDecorator');
const { ResiliencePolicy } = require('../../src/infrastructure/resilience/ResiliencePolicy');
const { NotFoundError, ValidationError } = require('../../src/domain/errors/DomainError');

describe('Aplicación e Infraestructura - Casos de uso con Mocks, Decorator y Resiliencia', () => {
  const catalogoMock = [
    new Peluche({ id: 1, nombre: 'Oso Clásico', categoria: 'Peluches', precio: 45, descuento: 10, stock: 5 }),
    new Peluche({ id: 2, nombre: 'Corona Roja', categoria: 'Navidad', precio: 38, descuento: 0, stock: 3 })
  ];

  test('ListarPeluchesUseCase filtra por categoría y conDescuento usando Mock de repositorio', async () => {
    const repoMock = { obtenerTodos: jest.fn().mockResolvedValue(catalogoMock) };
    const useCase = new ListarPeluchesUseCase(repoMock);

    const filtrados = await useCase.execute({ categoria: 'Peluches', conDescuento: 'true' });

    expect(repoMock.obtenerTodos).toHaveBeenCalledTimes(1);
    expect(filtrados).toHaveLength(1);
    expect(filtrados[0].nombre).toBe('Oso Clásico');
    expect(filtrados[0].precioFinal).toBe(40.5);
  });

  test('ObtenerPeluchePorIdUseCase lanza ValidationError o NotFoundError', async () => {
    const repoMock = { obtenerPorId: jest.fn().mockResolvedValue(null) };
    const useCase = new ObtenerPeluchePorIdUseCase(repoMock);

    await expect(useCase.execute('abc')).rejects.toThrow(ValidationError);
    await expect(useCase.execute(999)).rejects.toThrow(NotFoundError);
  });

  test('RegistrarPedidoUseCase guarda pedido y publica evento pedidos.pedido_creado', async () => {
    const pelucheRepoMock = { obtenerPorId: jest.fn().mockResolvedValue(catalogoMock[0]) };
    const pedidoRepoMock = { guardar: jest.fn(async (pedido) => pedido) };
    const eventPublisherMock = { publicar: jest.fn().mockResolvedValue(undefined) };

    const useCase = new RegistrarPedidoUseCase(pelucheRepoMock, pedidoRepoMock, eventPublisherMock);
    const pedido = await useCase.execute({
      clienteNombre: 'Ana',
      items: [{ pelucheId: 1, cantidad: 2 }]
    });

    expect(pedido.total).toBe(81);
    expect(pedidoRepoMock.guardar).toHaveBeenCalledTimes(1);
    expect(eventPublisherMock.publicar).toHaveBeenCalledWith(
      'pedidos.pedido_creado',
      expect.objectContaining({ pedidoId: pedido.id, total: 81 })
    );
  });

  test('CachedPelucheRepositoryDecorator reutiliza caché e invalida tras crear', async () => {
    const innerMock = {
      obtenerTodos: jest.fn().mockResolvedValue(catalogoMock),
      crear: jest.fn().mockResolvedValue(catalogoMock[0])
    };
    const cached = new CachedPelucheRepositoryDecorator(innerMock, 5000);

    await cached.obtenerTodos();
    await cached.obtenerTodos();
    expect(innerMock.obtenerTodos).toHaveBeenCalledTimes(1);

    await cached.crear(catalogoMock[0]);
    await cached.obtenerTodos();
    expect(innerMock.obtenerTodos).toHaveBeenCalledTimes(2);
  });

  test('ResiliencePolicy reintenta fallo transitorio y ejecuta fallback si persiste', async () => {
    let intentos = 0;
    const policyRetry = new ResiliencePolicy({ timeoutMs: 500, retries: 2, retryDelayMs: 10, name: 'test-retry' });
    const ok = await policyRetry.execute(async () => {
      intentos++;
      if (intentos < 2) throw new Error('Fallo temporal');
      return 'OK';
    });
    expect(ok).toBe('OK');
    expect(intentos).toBe(2);

    const policyFallback = new ResiliencePolicy({
      timeoutMs: 200,
      retries: 0,
      fallbackFn: () => ['fallback'],
      name: 'test-fallback'
    });
    const res = await policyFallback.execute(async () => {
      throw new Error('Caída permanente');
    });
    expect(res).toEqual(['fallback']);
  });
});
