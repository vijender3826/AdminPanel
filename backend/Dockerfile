FROM ghcr.io/puppeteer/puppeteer:24.40.0 AS builder

USER root
WORKDIR /app

ENV PUPPETEER_SKIP_DOWNLOAD=true
ENV PUPPETEER_CACHE_DIR=/home/pptruser/.cache/puppeteer

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build


FROM ghcr.io/puppeteer/puppeteer:24.40.0 AS runner

USER root
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5030
ENV PUPPETEER_SKIP_DOWNLOAD=true
ENV PUPPETEER_CACHE_DIR=/home/pptruser/.cache/puppeteer

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist

RUN chown -R pptruser:pptruser /app

USER pptruser

EXPOSE 5030

CMD ["node", "dist/server.js"]
