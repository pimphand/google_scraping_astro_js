FROM node:22-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/
COPY packages/validation/package.json ./packages/validation/
COPY packages/providers/package.json ./packages/providers/
COPY packages/database/package.json ./packages/database/
RUN npm ci

FROM deps AS build
COPY tsconfig.base.json ./
COPY packages/validation ./packages/validation
COPY packages/providers ./packages/providers
COPY packages/database ./packages/database
COPY apps/api ./apps/api
RUN npm run build --workspace=@gmaps/validation \
 && npm run build --workspace=@gmaps/providers \
 && npm run build --workspace=@gmaps/database \
 && npm run build --workspace=@gmaps/api
# Replace the workspace symlinks in node_modules/@gmaps with real package dirs so the
# runtime image needs neither packages/ nor symlinks to resolve @gmaps/*.
RUN set -eu; \
    for p in validation providers database; do \
      rm -rf "node_modules/@gmaps/$p"; \
      mkdir -p "node_modules/@gmaps/$p"; \
      cp packages/$p/package.json "node_modules/@gmaps/$p/package.json"; \
      cp -R packages/$p/dist "node_modules/@gmaps/$p/dist"; \
      if [ -d packages/$p/node_modules ]; then cp -R packages/$p/node_modules "node_modules/@gmaps/$p/node_modules"; fi; \
    done; \
    rm -f node_modules/@gmaps/api

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/package.json ./
USER node
EXPOSE 3001
CMD ["node", "dist/index.js"]
