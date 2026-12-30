# syntax=docker/dockerfile:1

FROM node:26.15.1-alpine3.25 AS builder
WORKDIR /app
# Node no longer bundles corepack; pnpm comes from `packageManager` in package.json.
RUN npm install -g corepack@0.37.0 && corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

# Nitro output is self-contained: no node_modules in the runtime image.
FROM node:26.15.1-alpine3.25
# The server only needs node; npm brings its own dependencies, with their advisories.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
ARG BUILD_VERSION=0.0.1-dev
ARG BUILD_DATE=
LABEL org.opencontainers.image.title="exchange-rates-web" \
      org.opencontainers.image.licenses="BUSL-1.1" \
      org.opencontainers.image.version="${BUILD_VERSION}" \
      org.opencontainers.image.created="${BUILD_DATE}"
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000
# Reported by /version. A file and not ENV: recreating a container can carry over
# the old variables and keep reporting the previous release.
RUN printf '{"version":"%s","buildDate":"%s"}\n' "${BUILD_VERSION}" "${BUILD_DATE}" > /etc/app-build-info.json
COPY --from=builder --chown=node:node /app/.output ./.output
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/robots.txt >/dev/null || exit 1
CMD ["node", ".output/server/index.mjs"]
