FROM node:20-alpine AS build
WORKDIR /app
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY . .
RUN npm run build && ls -la /app/dist && ls -la /app/dist/assets

FROM caddy:2-alpine
COPY --from=build /app/dist /srv
RUN ls -la /srv && ls -la /srv/assets || true
RUN printf ':3000 {\n  root * /srv\n  try_files {path} /index.html\n  file_server\n}\n' > /etc/caddy/Caddyfile
EXPOSE 3000