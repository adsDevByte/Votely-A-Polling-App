
FROM node:18-alpine AS client-builder

WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client/ ./
RUN npm run build


FROM node:18-alpine

WORKDIR /app


COPY server/package*.json ./
RUN npm install --omit=dev


COPY server/src ./src


COPY --from=client-builder /app/client/dist ./public

EXPOSE 3001

ENV NODE_ENV=production

CMD ["node", "src/index.js"]
