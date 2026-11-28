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

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/node_modules ./node_modules
# @gmaps/* in node_modules are symlinks to packages/*, so the workspace packages must exist at runtime
COPY --from=build /app/packages/validation/package.json ./packages/validation/package.json
COPY --from=build /app/packages/validation/dist ./packages/validation/dist
COPY --from=build /app/packages/validation/node_modules ./packages/validation/node_modules
COPY --from=build /app/packages/providers/package.json ./packages/providers/package.json
COPY --from=build /app/packages/providers/dist ./packages/providers/dist
COPY --from=build /app/packages/providers/node_modules ./packages/providers/node_modules
COPY --from=build /app/packages/database/package.json ./packages/database/package.json
COPY --from=build /app/packages/database/dist ./packages/database/dist
COPY --from=build /app/apps/api/package.json ./
USER node
EXPOSE 3001
CMD ["node", "dist/index.js"]
