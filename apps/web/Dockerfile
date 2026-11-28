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
RUN npm run build --workspace=@gmaps/web

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/web/dist ./dist
COPY --from=build /app/apps/web/package.json ./
USER node
EXPOSE 4321
CMD ["node", "dist/server/entry.mjs"]
