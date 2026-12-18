FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm@12.21.0
WORKDIR /app
COPY --chown=node:node . .
RUN chown node:node /app
USER node
RUN pnpm install --frozen-lockfile && pnpm build
CMD ["pnpm", "exec", "next", "start", "apps/web"]
