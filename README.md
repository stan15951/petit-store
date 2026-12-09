# Kusi — Catálogo Virtual de Peluches y Regalos (`petit-store`)

Proyecto de teoría del curso **Construcción y Evolución de Software [IS-388]** — Escuela Profesional de Ingeniería de Sistemas, Universidad Nacional San Cristóbal de Huamanga (UNSCH).

## 1. Arquitectura y Patrones Implementados (Sílabo IS-388)

| Unidad / Tema | Implementación en el repositorio |
| :--- | :--- |
| **Clean Code y SOLID** | Separación de responsabilidades (SRP), inversión de dependencias mediante puertos (`backend/src/domain/ports/Repositories.js`) y validaciones de dominio en entidades. |
| **Patrones de Diseño (GoF)** | **Strategy + Factory Method** (`DescuentoStrategy.js`), **Builder** (`PedidoBuilder.js`), **Adapter** (`JsonPelucheRepository.js`, `PostgresPelucheRepository.js`), **Decorator** (`CachedPelucheRepositoryDecorator.js`) y **Facade** (`CatalogoFacade.js`). |
| **Arquitectura Limpia / Hexagonal** | Capas `domain/`, `application/`, `infrastructure/` y `presentation/` en `backend/src/`. |
| **API REST Segura y Documentada** | OpenAPI 3.0 / **Swagger UI** en `/api-docs`, autenticación **JWT** (`/api/auth/login`) con control por roles (`admin`), validación de esquemas con **Zod**, cabeceras OWASP con **Helmet**, CORS configurable y middleware centralizado de excepciones. |
| **Resiliencia y Tolerancia a Fallos** | **Timeout + Retry + Circuit Breaker** (`opossum`) en `ResiliencePolicy.js` con respaldo local automático; **Rate Limiting** (`express-rate-limit`) en `/api`; **Timeout + Retry + datosFallback** con `AbortController` en `frontend/js/app.js`. |
| **Mensajería Asíncrona** | Publicador/Consumidor de eventos `pedidos.pedido_creado` con **RabbitMQ** (`amqplib`) en Docker y respaldo en memoria (`InMemoryEventPublisher`) en local. |
| **Observabilidad** | Logs estructurados en JSON (**Pino**) con `X-Correlation-Id`, trazas con **OpenTelemetry** (`@opentelemetry/api`) y **Health Checks** (`/health`, `/health/ready`). |
| **Pruebas Automatizadas** | Pruebas unitarias con mocks/stubs (`backend/tests/unit/`), pruebas de integración API con **Supertest**, pruebas con **Testcontainers** (`postgres.testcontainers.test.js`) y pruebas de carga con **k6** (`perf/load-test.js`). |
| **Contenedores y CI/CD** | `Dockerfile` multi-stage, `docker-compose.yml` (`app` + `postgres` + `rabbitmq`) y pipeline en `.github/workflows/ci.yml` (ESLint, Jest con cobertura, auditoría + CodeQL SAST y build Docker). |

## 2. Estructura del Proyecto

```text
petit-store/
├── backend/
│   ├── data/peluches.json              # Catálogo inicial (13 ítems)
│   ├── src/
│   │   ├── domain/                     # Entidades, Estrategias, Builder, Puertos, Errores
│   │   ├── application/                # Casos de uso y CatalogoFacade
│   │   ├── infrastructure/             # Repositorios JSON/Postgres, Cache, RabbitMQ, Resiliencia, Pino/OTel
│   │   ├── presentation/               # Rutas Express, JWT, Zod, Swagger, ErrorHandler
│   │   ├── app.js / container.js / server.js
│   └── tests/                          # Pruebas unitarias (mocks) e integración (Supertest / Testcontainers)
├── frontend/                           # SPA en HTML5, CSS3 y Vue 3 CDN + WhatsApp checkout
├── db/init.sql                         # Esquema y semilla PostgreSQL
├── perf/load-test.js                   # Script de pruebas de carga con k6
├── Dockerfile                          # Multi-stage optimizado
├── docker-compose.yml                  # App + PostgreSQL 16 + RabbitMQ
└── .github/workflows/ci.yml            # Pipeline CI/CD + SAST
```

## 3. Ejecución Rápida

### Modo local (Node.js + JSON / memoria)
```bash
cd backend
npm install
npm start
```
- Tienda Web: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/api-docs`
- Health Check: `http://localhost:3000/health`

### Modo completo distribuido (Docker Compose: App + PostgreSQL + RabbitMQ)
```bash
docker compose up --build
```
- RabbitMQ Management UI: `http://localhost:15672` (`guest` / `guest`)

### Pruebas, Lint y Carga
```bash
cd backend
npm run lint
npm test
npm run test:coverage

# Con Docker activo (opcional Testcontainers):
# RUN_TESTCONTAINERS=true npm run test:integration

# Con k6 instalado:
# k6 run ../perf/load-test.js
```

## 4. Documentación de Agilidad, DORA y Sustentación
- [Evidencias de Agilidad y Métricas DORA](docs/AGILIDAD_Y_DORA.md)
- [Guion y Checklist de Sustentación Final](docs/SUSTENTACION_FINAL.md)
