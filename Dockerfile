FROM node:22.14-bookworm-slim AS build

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

ENV npm_config_python=/usr/bin/python3

WORKDIR /app/backend-admin

COPY backend-admin/package.json backend-admin/package-lock.json ./
RUN npm ci

COPY backend-admin/ ./
COPY start-container.mjs /app/start-container.mjs

# Next.js embeds these public values into the browser bundle during the build.
# Never declare server secrets here.
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_API_KEY
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_RECAPTCHA_SITE_KEY
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_RAILWAY_SERVICE_ID

RUN npm run build

FROM node:22.14-bookworm-slim AS runtime

WORKDIR /app/backend-admin

COPY --from=build /app/backend-admin ./
COPY --from=build /app/start-container.mjs /app/start-container.mjs

ENV NODE_ENV=production
EXPOSE 4000 3000

CMD ["node", "/app/start-container.mjs"]
