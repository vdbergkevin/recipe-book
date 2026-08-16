FROM oven/bun:1.3.13 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM oven/bun:1.3.13-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PUBLIC_APP_NAME="Antojo a la mano"
LABEL org.opencontainers.image.source="https://github.com/vdbergkevin/recipe-book"
COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/drizzle-postgres ./drizzle-postgres
COPY --from=build /app/node_modules ./node_modules
RUN mkdir -p /app/data
EXPOSE 3000
CMD ["bun", "build/index.js"]
