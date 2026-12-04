# syntax=docker/dockerfile:1.7

# ── Build stage ──────────────────────────────────────────────
# Pinned by digest so a base-image rebase can't silently change behaviour.
# Tag kept inline for human readability — update both together.
# Current: node 26.14.0 (alpine)
FROM node:26-alpine@sha256:0b8e30cad39525bc7475b098af04fae90f37a981945a51bc129288087ec9129f AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# ── Runtime stage — serve static files with unprivileged Nginx ──
# nginxinc/nginx-unprivileged runs as UID 101 (nginx) — the container
# never needs root capabilities. Modern Docker namespaces let UID 101
# bind to port 80 (nginx.conf listens there); the image's default port
# is 8080 if you ever need to move it.
# The `-slim` variant ships without the xslt / geoip / image-filter / njs
# modules we don't use, which keeps the runtime image at ~13 MB.
# Current: nginx 1.30.1 (alpine, slim)
FROM nginxinc/nginx-unprivileged:stable-alpine-slim@sha256:e5e0b92bdea32d4999b67c722172abbf3d82db18d033f291adc0942d74c34626 AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
