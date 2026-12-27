FROM node:20-alpine

# The build context is the repository root: frontend/ imports ../shared through
# the @shared/* path alias in tsconfig.json.
WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install

COPY shared /app/shared
COPY frontend/ ./

# NEXT_PUBLIC_* is inlined at build time by Next.js, so the API URL must be
# provided as a build argument when building the image.
ARG NEXT_PUBLIC_API_URL=http://localhost:3001/api
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build

EXPOSE 3000
CMD ["npm", "run", "start"]