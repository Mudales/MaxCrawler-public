# ── stage 1: build the web dashboard (web/ → static files) ──────────────────
FROM node:22-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm run build

# ── stage 2: the Flask server ───────────────────────────────────────────────
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# The build lives outside /app: docker-compose bind-mounts the project over /app,
# which would otherwise hide it. server.py reads its location from WEB_DIST.
COPY --from=web /web/dist /opt/maxcrawler-web
ENV WEB_DIST=/opt/maxcrawler-web

# Create sessions directory for cookie persistence
RUN mkdir -p .sessions

EXPOSE 5000

ENV FLASK_HOST=0.0.0.0

CMD ["python", "server.py"]
