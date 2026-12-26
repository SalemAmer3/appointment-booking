FROM node:22-bookworm-slim

WORKDIR /app

RUN apt-get update \
    && apt-get install -y openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

RUN DATABASE_URL="postgresql://unused:unused@localhost:5432/unused" \
    npx --no-install prisma generate

EXPOSE 3000

CMD ["sh", "-c", "npx --no-install prisma migrate deploy && exec node src/server.cjs"]
