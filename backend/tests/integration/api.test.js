const fs = require('fs');
const os = require('os');
const path = require('path');
const request = require('supertest');
const { createApp } = require('../../src/app');
const { JsonPelucheRepository } = require('../../src/infrastructure/repositories/JsonPelucheRepository');

describe('API REST Integración (Supertest)', () => {
  let app;
  let tempFile;

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    const srcData = path.join(__dirname, '..', '..', 'data', 'peluches.json');
    tempFile = path.join(os.tmpdir(), `peluches-test-${Date.now()}.json`);
    fs.copyFileSync(srcData, tempFile);

    const repo = new JsonPelucheRepository(tempFile);
    ({ app } = createApp({ pelucheRepository: repo, skipCache: true }));
  });

  afterEach(() => {
    if (tempFile && fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
    }
  });

  test('GET /health y /health/ready responden estado operativo', async () => {
    const h1 = await request(app).get('/health');
    expect(h1.statusCode).toBe(200);
    expect(h1.body.status).toBe('UP');
    expect(h1.headers['x-correlation-id']).toBeDefined();

    const h2 = await request(app).get('/health/ready');
    expect(h2.statusCode).toBe(200);
    expect(h2.body.status).toBe('READY');
  });

  test('GET /api/peluches y /api/categorias retornan catálogo esperado', async () => {
    const res = await request(app).get('/api/peluches?categoria=Navidad');
    expect(res.statusCode).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.total).toBeGreaterThanOrEqual(3);

    const cats = await request(app).get('/api/categorias');
    expect(cats.statusCode).toBe(200);
    expect(cats.body.data).toEqual(['Peluches', 'Regalos', 'Navidad']);
  });

  test('GET /api/peluches/:id valida 400 y 404 correctamente', async () => {
    const bad = await request(app).get('/api/peluches/no-es-numero');
    expect(bad.statusCode).toBe(400);

    const missing = await request(app).get('/api/peluches/9999');
    expect(missing.statusCode).toBe(404);
  });

  test('POST /api/pedidos registra pedido válido y rechaza producto agotado (409)', async () => {
    const ok = await request(app)
      .post('/api/pedidos')
      .send({ clienteNombre: 'Lucía', items: [{ pelucheId: 1, cantidad: 2 }] });
    expect(ok.statusCode).toBe(201);
    expect(ok.body.data.total).toBe(81);
    expect(ok.body.data.mensajeWhatsApp).toContain('Oso Clásico Marrón');

    const agotado = await request(app)
      .post('/api/pedidos')
      .send({ items: [{ pelucheId: 5, cantidad: 1 }] });
    expect(agotado.statusCode).toBe(409);
  });

  test('POST /api/peluches exige JWT y permite creación con rol admin', async () => {
    const sinToken = await request(app).post('/api/peluches').send({
      nombre: 'Peluche Test',
      categoria: 'Peluches',
      precio: 30,
      stock: 4
    });
    expect(sinToken.statusCode).toBe(401);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ username: process.env.ADMIN_USER || 'admin', password: process.env.ADMIN_PASS || 'kusi2026' });
    expect(login.statusCode).toBe(200);

    const creado = await request(app)
      .post('/api/peluches')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ nombre: 'Pingüino Polar', categoria: 'Peluches', precio: 35, stock: 6 });
    expect(creado.statusCode).toBe(201);
    expect(creado.body.data.nombre).toBe('Pingüino Polar');
  });

  test('GET /api-docs.json expone especificación OpenAPI 3.0', async () => {
    const docs = await request(app).get('/api-docs.json');
    expect(docs.statusCode).toBe(200);
    expect(docs.body.openapi).toBe('3.0.3');
  });
});
