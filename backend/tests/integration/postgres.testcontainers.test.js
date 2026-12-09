const { Pool } = require('pg');
const { PostgreSqlContainer } = require('@testcontainers/postgresql');
const { PostgresPelucheRepository } = require('../../src/infrastructure/repositories/PostgresPelucheRepository');

const runContainers = process.env.RUN_TESTCONTAINERS === 'true';
const describeIf = runContainers ? describe : describe.skip;

describeIf('Integración real con Testcontainers (PostgreSQL)', () => {
  let container;
  let pool;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:16-alpine').start();
    pool = new Pool({ connectionString: container.getConnectionUri() });
    await pool.query(`
      CREATE TABLE peluches (
        id SERIAL PRIMARY KEY,
        nombre VARCHAR(120) NOT NULL,
        categoria VARCHAR(40) NOT NULL,
        descripcion TEXT DEFAULT '',
        precio NUMERIC(10,2) NOT NULL DEFAULT 0,
        descuento INT NOT NULL DEFAULT 0,
        dimensiones JSONB DEFAULT '{"alto":"0","ancho":"0","profundidad":"0"}',
        imagen TEXT DEFAULT '',
        stock INT NOT NULL DEFAULT 0
      );
    `);
  }, 60000);

  afterAll(async () => {
    if (pool) await pool.end();
    if (container) await container.stop();
  });

  test('PostgresPelucheRepository crea y consulta productos contra PostgreSQL real', async () => {
    const repo = new PostgresPelucheRepository(pool);
    const creado = await repo.crear({
      nombre: 'Oso Testcontainer',
      categoria: 'Peluches',
      precio: 49.9,
      descuento: 10,
      stock: 8
    });

    expect(creado.id).toBe(1);
    const todos = await repo.obtenerTodos();
    expect(todos).toHaveLength(1);
    expect(todos[0].obtenerPrecioFinal()).toBe(44.91);
  });
});
