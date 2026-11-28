FROM node:22-alpine AS base
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json* ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
COPY packages/validation/package.json ./packages/validation/
COPY packages/providers/package.json ./packages/providers/
COPY packages/database/package.json ./packages/database/
RUN npm ci

FROM deps AS build
COPY tsconfig.base.json ./
COPY apps/web ./apps/web
RUN npm run build --workspace=@gmaps/web && test -s apps/web/dist/server/entry.mjs

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321
# Astro's runtime deps are installed under apps/web/node_modules, so keep the
# workspace layout: Node resolves them from the entry's parent directories.
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/web/node_modules ./apps/web/node_modules
COPY --from=build --chown=node:node /app/apps/web/dist ./apps/web/dist
COPY --from=build /app/apps/web/package.json ./apps/web/package.json
USER node
EXPOSE 4321
CMD ["node", "apps/web/dist/server/entry.mjs"]
