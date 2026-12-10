FROM node:20-alpine

# The build context is the repository root: frontend/ imports ../shared through
# the @shared/* path alias in tsconfig.json.
WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install

COPY shared /app/shared
COPY frontend/ ./

RUN npm run build

EXPOSE 3000
CMD ["npm", "run", "start"]
