FROM node:20-alpine

# Prisma engines need OpenSSL on Alpine.
RUN apk add --no-cache openssl

# The build context is the repository root, because backend/ imports ../shared.
WORKDIR /app/backend

COPY backend/package.json backend/package-lock.json* ./
RUN npm install

COPY backend/prisma ./prisma
RUN npx prisma generate

COPY shared /app/shared
COPY backend/ ./

RUN npm run build

EXPOSE 3001
CMD ["npm", "run", "start:prod"]
