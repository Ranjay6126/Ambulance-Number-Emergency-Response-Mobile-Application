# syntax=docker/dockerfile:1

# --- build -----------------------------------------------------------------
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# Drop dev dependencies so only the runtime tree is carried forward.
RUN npm prune --omit=dev

# --- runtime ---------------------------------------------------------------
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production

# Run as the unprivileged user that ships with the official image.
USER node

COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/package.json ./package.json

# The directory snapshot the API serves. It lives outside `dist` because it is
# data, not compiled output, so it is copied in explicitly.
COPY --chown=node:node data ./data

# The OpenAPI document is read at start-up from the package root.
COPY --chown=node:node openapi.json ./openapi.json

ENV PORT=4000
EXPOSE 4000

# `wget` ships with Alpine; the endpoint is cheap and dependency-free.
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/healthz || exit 1

CMD ["node", "dist/index.js"]
