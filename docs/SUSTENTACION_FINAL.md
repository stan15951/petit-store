# Guion y Checklist de Sustentación Final (Sem. 15 — IS-388)

Duración sugerida de exposición + demo en vivo: **8 a 10 minutos**.

---

## 1. Preparación antes de empezar la demo (2 min antes)
Ejecutar en la carpeta raíz `petit-store`:

```powershell
docker compose up -d
docker ps --filter "name=kusi-"
```

Verificar en navegador que respondan:
- Tienda Web: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api-docs`
- Readiness Probe: `http://localhost:3000/health/ready`
- RabbitMQ UI: `http://localhost:15672`

---

## 2. Guion por bloques (alineado al sílabo IS-388)

### Bloque 1 — Problema de Negocio y Gestión Ágil (1.5 min)
- **Negocio:** Kusi vendía solo por Facebook con demoras de respuesta, sin catálogo con precios/descuentos ni armado directo de pedido hacia WhatsApp (`+51 999400862`).
- **Agilidad:** Mostrar Jira (`PET-4`, `PET-5`, `PET-6` y Sprint `PET-7`..`PET-10`) + GitHub Ruleset (`Proteccion main y develop`) + flujo Gitflow con PRs `#1`, `#2`, `#3`.

### Bloque 2 — Arquitectura Limpia y Patrones GoF (2 min)
Mostrar la estructura de carpetas en `backend/src/`:
- **Dominio (`domain/`):** Reglas puras sin dependencias externas (`Peluche`, `Pedido`, `Repositories` como puertos, `DomainError`).
- **Aplicación (`application/`):** Casos de uso aislados (`ListarPeluchesUseCase`, `CrearPelucheUseCase`, `RegistrarPedidoUseCase`).
- **Infraestructura (`infrastructure/`) y Presentación (`presentation/`):** Adaptadores concretos e inyección manual en `backend/src/container.js`.
- **6 Patrones GoF aplicados con propósito real:**
  1. **Factory Method + Strategy** (`domain/strategies/DescuentoStrategy.js`): cálculo extensible de descuentos por porcentaje/categoría.
  2. **Builder** (`domain/builders/PedidoBuilder.js`): armado paso a paso del pedido y del mensaje WhatsApp.
  3. **Adapter** (`JsonPelucheRepository.js` y `PostgresPelucheRepository.js`): intercambio transparente entre archivo JSON y PostgreSQL.
  4. **Decorator** (`CachedPelucheRepositoryDecorator.js`): caché TTL en memoria sobre cualquier repositorio sin modificarlo.
  5. **Facade** (`application/facades/CatalogoFacade.js`): punto de entrada unificado para los controladores Express.

### Bloque 3 — Seguridad API REST y Documentación OpenAPI (1.5 min)
- Abrir `http://localhost:3000/api-docs` (**Swagger UI**) y mostrar contratos y esquemas.
- Explicar protecciones en `app.js` y `presentation/middlewares/`:
  - **JWT + RBAC** (`authMiddleware.js`): `POST /api/peluches` y `GET /api/pedidos` requieren rol `admin`.
  - **Validación Zod** (`validationMiddleware.js`): rechazo estructurado `400 VALIDATION_ERROR`.
  - **Helmet (CSP explícito)**, **CORS restringido**, **Rate Limiting diferenciado** (`readLimiter`, `apiLimiter`, `authLimiter`) y **`errorHandler` global** sin filtrar stack traces.

### Bloque 4 — Resiliencia, Mensajería Asíncrona y Observabilidad (2 min)
- **Resiliencia (`ResiliencePolicy.js` y `frontend/js/app.js`):**
  - En backend: Timeout + Retry + **Circuit Breaker (`opossum`)** sobre PostgreSQL con fallback automático al catálogo local si la BD falla.
  - En frontend: `AbortController` + reintentos + `datosFallback` para que el cliente nunca vea la tienda caída.
- **Demo en vivo de RabbitMQ + Observabilidad:**
  1. Abrir `http://localhost:3000`, agregar un peluche al carrito y finalizar/registrar pedido (o probar `POST /api/pedidos` en Swagger).
  2. Mostrar `http://localhost:3000/health/ready` (estado de PostgreSQL, Circuit Breaker y RabbitMQ).
  3. Mostrar en terminal `docker logs kusi-app --tail 15` para evidenciar:
     - Logs JSON estructurados con **Pino** + `correlationId` (`X-Correlation-Id`).
     - Evento `pedidos.pedido_creado` publicado y procesado por el consumidor **RabbitMQ**.
     - Traza instrumentada con **OpenTelemetry** (`infrastructure/observability/telemetry.js`).

### Bloque 5 — Pruebas, CI/CD y Métricas DORA (2 min)
- Mostrar los 4 niveles de prueba: unitarias (`mocks/stubs`), integración API (`Supertest`), integración con BD real (**Testcontainers** `postgres.testcontainers.test.js` → 4 suites / 17 tests) y carga (**k6** `perf/load-test.js` → 100% checks, `p(95) = 2.66 ms`).
- Mostrar `.github/workflows/ci.yml` + pestaña **GitHub Actions** (`lint-and-test`, `security-sast` con CodeQL, `docker-build`).
- Cerrar presentando `docs/AGILIDAD_Y_DORA.md` con las 4 métricas DORA (Frecuencia, Lead Time, CFR con corrección real de CodeQL y despliegue, y MTTR).
