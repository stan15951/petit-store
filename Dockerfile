# Etapa 1: Instalación y verificación en entorno de construcción
FROM node:22-alpine AS builder
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev

# Etapa 2: Imagen final ligera y segura (multi-stage)
FROM node:22-alpine AS runner
WORKDIR /app/backend

ENV NODE_ENV=production
ENV PORT=3000

COPY --from=builder /app/backend/node_modules ./node_modules
COPY backend/package*.json ./
COPY backend/server.js ./
COPY backend/src ./src
COPY backend/data ./data
COPY frontend /app/frontend

RUN chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "src/server.js"]
