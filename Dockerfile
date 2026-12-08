# Multi-Stage Production Dockerfile for BoostPanel Platform
FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
# better-sqlite3 has no prebuilt binary for node:20-alpine (musl) — it falls
# back to node-gyp, which needs Python + build tools
RUN apk add --no-cache python3 make g++
RUN npm ci --omit=dev

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001

# Add standard curl for container health checks
RUN apk add --no-cache curl

COPY package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY . .

# Ensure non-root permissions
RUN chown -R node:node /app
USER node

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/public-api/settings || exit 1

CMD ["node", "server.js"]
