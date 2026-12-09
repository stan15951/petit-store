# Evidencias de Agilidad, Métricas DORA y Verificación (IS-388)

Proyecto: **Kusi — Catálogo Virtual de Peluches y Regalos (`petit-store`)**  
Curso: **Construcción y Evolución de Software [IS-388] — UNSCH (2026-II)**  
Marco de referencia: *Accelerate* (Forsgren, Humble & Kim, 2018) y gestión ágil Scrum + Gitflow.

---

## 1. Evidencia de Agilidad (Jira + Gitflow + Control de Calidad)

### 1.1 Tablero Ágil en Jira (`petit-store-is388.atlassian.net` — Proyecto `PET`)
Estructura organizada en épicas e ítems técnicos del backlog:

- **Épicas registradas:**
  - `PET-4`: Configuración, Arquitectura y Base
  - `PET-5`: Catálogo Público de Peluches
  - `PET-6`: Panel Administrativo y Seguridad
- **Actividades registradas en Sprint 1:**
  - `PET-7`: Configurar repositorio GitHub, ramas protegidas, acuerdos e integración Jira-GitHub
  - `PET-8`: Estructurar Backend en Arquitectura Limpia/Hexagonal y configurar pruebas unitarias
  - `PET-9`: Implementar modelo físico de BD (categorías, productos con medidas/color, imágenes, descuentos, usuarios)
  - `PET-10`: Configurar proyecto base Frontend en Vue.js 3 y conexión inicial con API

> **Nota para evidencias gráficas:** Al completar los tickets del Sprint en el Tablero/Backlog y cerrar el Sprint en Jira, adjuntar las capturas reales de *Resumen*, *Tablero* y *Cronograma*.

### 1.2 Acuerdos Técnicos: Definition of Ready (DoR) y Definition of Done (DoD)
- **Definition of Ready (DoR):**
  - Historia/tarea vinculada a un requerimiento funcional/no funcional (`RF-01`..`RF-07`, `RNF-01`..`RNF-04`) o criterio del sílabo IS-388.
  - Criterios de aceptación definidos y dependencias técnicas identificadas.
- **Definition of Done (DoD):**
  - Código implementado respetando capas de Arquitectura Limpia (`domain`, `application`, `infrastructure`, `presentation`).
  - Análisis estático sin errores (`npm run lint` con ESLint).
  - Pruebas unitarias e integración en verde (`npm test` / `RUN_TESTCONTAINERS=true`).
  - Cambios integrados vía Pull Request hacia rama protegida `develop` (Ruleset `Proteccion main y develop`) con pipeline CI/CD aprobado.

### 1.3 Flujo Gitflow y Trazabilidad de Pull Requests

| PR | Rama origen → destino | Commit merge / tip | Propósito principal |
| :--- | :--- | :--- | :--- |
| **#1** | `feature/catalogo-kusi` → `develop` | `72a2cae` | Subida inicial del catálogo virtual Kusi, imágenes y productos base (`0dfb6e1`, `88937cf`, `bb6fbbc`). |
| **#2** | `feature/arquitectura-is388` → `develop` | `7c12a29` | Arquitectura Limpia/Hexagonal, 6 patrones GoF, JWT/Zod/Helmet/Swagger, resiliencia, RabbitMQ, Pino/OTel, Testcontainers, k6, Docker y CI/CD (`e668870`) + corrección alertas CodeQL (`81cdc9c`). |
| **#3** | `fix/deploy-docker-rate-limit` → `develop` | `687b790` | Ajustes verificados en despliegue real: puerto Postgres `5433:5432`, reintento de consumidor RabbitMQ al arranque y `readLimiter` para consultas GET bajo carga (`ad04ef6`). |

---

## 2. Métricas DORA (Evidencia Empírica del Repositorio)

Ventana observada en repositorio (`git log` desde `2026-12-02` hasta `2026-12-08`):

### 2.1 Deployment Frequency (Frecuencia de Despliegue / Integración)
- **Registro observado:** `3` Pull Requests integrados a `develop` en la jornada de integración continua (`2026-12-08`), más validación de empaquetado en contenedor Docker multi-stage y despliegue local completo (`kusi-app` + `kusi-postgres` + `kusi-rabbitmq`).
- **Automatización asociada:** Cada `push` y `pull_request` sobre `main` y `develop` dispara `.github/workflows/ci.yml` con compilación de imagen Docker (`docker build -t kusi-petit-store:ci .`).

### 2.2 Lead Time for Changes (Tiempo de Entrega para Cambios)
Medido desde el primer commit de la rama/cambio hasta su merge en `develop`:

| Cambio | Commit inicial | Merge en `develop` | Lead Time observado |
| :--- | :--- | :--- | :--- |
| **PR #1** (`feature/catalogo-kusi`) | `0dfb6e1` (`16:56:25`) | `72a2cae` (`17:49:34`) | **~53 min** |
| **PR #2** (`feature/arquitectura-is388`) | `e668870` (`18:20:22`) | `7c12a29` (`18:44:35`) | **~24 min** |
| **PR #3** (`fix/deploy-docker-rate-limit`) | `ad04ef6` (`19:20:28`) | `687b790` (`19:23:05`) | **~3 min** |

### 2.3 Change Failure Rate (Tasa de Fallo de Cambios)
Registro transparente de incidentes detectados en validación previa y pipeline:
- **Validación en Pull Requests (`#1`, `#2`, `#4` en GitHub Actions):** `3/3` corridas exitosas en PR (`0%` de fallo al mergear). Durante la revisión previa de PR `#2` se detectaron alertas SAST (CSP, CORS y rate-limit) corregidas en el commit `81cdc9c`.
- **Validación en `push` a `develop` (corridas `#3` y `#5` en GitHub Actions):** Ambas pasaron `lint-and-test` y `docker-build`, pero fallaron en `Escaneo de Seguridad y Auditoría (SAST)` (`Finalizar análisis CodeQL`) debido a `Resource not accessible by integration` por ausencia de permisos explícitos (`security-events: write`) en `.github/workflows/ci.yml`.
- **Validación en despliegue Docker / k6:** En la primera prueba de stack completo se detectaron 3 incidencias ambientales/de arranque (conflicto de puerto `5432`, conexión inicial antes de abrir AMQP `5672`, y bloqueo HTTP `429` a las 120 req/min bajo prueba de carga `k6`), resueltas en PR `#3` (`ad04ef6`).

### 2.4 Mean Time to Recovery (MTTR — Tiempo Medio de Recuperación)
- **Incidente de despliegue Docker / k6:** Diagnosticado y resuelto dentro del mismo ciclo de pruebas mediante `ad04ef6` y PR `#3` (merge en ~3 min desde el commit de corrección).
- **Incidente CodeQL en `push` a `develop`:** Diagnosticado a partir del log del job `147934187744` y corregido agregando permisos de mínimo privilegio en `.github/workflows/ci.yml` (`contents: read` global y `actions: read` + `contents: read` + `security-events: write` en `security-sast`).

---

## 3. Resultados de Verificación Integral (Tras el último cambio de código)

### 3.1 Pruebas Automatizadas + Testcontainers PostgreSQL real
Ejecutado con `RUN_TESTCONTAINERS=true`:
- **ESLint (`eslint src tests`):** `0` errores.
- **Jest (`4` suites, `17` tests en `7.453 s`):**
  - `tests/integration/postgres.testcontainers.test.js` — **PASS** (`5.717 s`, PostgreSQL real en contenedor efímero)
  - `tests/integration/api.test.js` — **PASS**
  - `tests/unit/domain.test.js` — **PASS**
  - `tests/unit/useCases.test.js` — **PASS**

### 3.2 Pruebas de Carga con k6 (`perf/load-test.js`)
Ejecutado con contenedor `grafana/k6` contra `http://kusi-app:3000` (etapas: rampa a 10 VUs, 25 VUs sostenidos y enfriamiento):
- `checks_succeeded`: **100.00%** (`3152` de `3152` checks)
- `http_req_failed`: **0.00%** (`0` de `2364` peticiones)
- `http_reqs`: **2364** (`39.21 req/s`)
- `http_req_duration`: `avg = 1.1 ms`, `p(90) = 1.72 ms`, `p(95) = 2.66 ms`, `max = 26.09 ms`
- Umbrales verificados: `p(95) < 300` (**aprobado**) y `rate < 0.01` (**aprobado**).

### 3.3 Despliegue Distribuido y Mensajería en Vivo
- Contenedores activos en `docker compose`: `kusi-app` (`healthy`, `:3000`), `kusi-postgres` (`healthy`, `:5433->5432`) y `kusi-rabbitmq` (`healthy`, `:5672` y `:15672`).
- `GET /health/ready` → `200 READY` (`repository.adapter: "postgres"`, `breaker.closed: true`, `messaging.broker: "rabbitmq"`, `exchange: "kusi.eventos"`).
- `POST /api/pedidos` → `201 Created` con publicación y consumo verificado en logs JSON de Pino (`"Evento publicado en RabbitMQ"` y `"Consumidor RabbitMQ procesó evento"` para `pedidos.pedido_creado`).
