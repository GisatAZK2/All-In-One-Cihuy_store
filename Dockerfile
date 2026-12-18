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
ARG VITE_BACKEND_URL
ARG VITE_GOOGLE_CLIENT_ID
ARG VITE_RECAPTCHA_SITE_KEY
ARG VITE_FACEBOOK_URL
ARG VITE_INSTAGRAM_URL
ARG VITE_TWITTER_URL

RUN npm run build

FROM node:22.14-bookworm-slim AS client-build

WORKDIR /app/client-user

ARG NEXT_PUBLIC_API_KEY
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID
ARG NEXT_PUBLIC_RECAPTCHA_SITE_KEY
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_RAILWAY_SERVICE_ID

ENV NEXT_PUBLIC_API_KEY=${NEXT_PUBLIC_API_KEY}
ENV NEXT_PUBLIC_GOOGLE_CLIENT_ID=${NEXT_PUBLIC_GOOGLE_CLIENT_ID}
ENV NEXT_PUBLIC_RECAPTCHA_SITE_KEY=${NEXT_PUBLIC_RECAPTCHA_SITE_KEY}
ENV NEXT_PUBLIC_SUPABASE_URL=${NEXT_PUBLIC_SUPABASE_URL}
ENV NEXT_PUBLIC_SUPABASE_ANON_KEY=${NEXT_PUBLIC_SUPABASE_ANON_KEY}
ENV NEXT_PUBLIC_RAILWAY_SERVICE_ID=${NEXT_PUBLIC_RAILWAY_SERVICE_ID}
ENV VITE_BACKEND_URL=${VITE_BACKEND_URL}
ENV VITE_GOOGLE_CLIENT_ID=${VITE_GOOGLE_CLIENT_ID}
ENV VITE_RECAPTCHA_SITE_KEY=${VITE_RECAPTCHA_SITE_KEY}
ENV VITE_FACEBOOK_URL=${VITE_FACEBOOK_URL}
ENV VITE_INSTAGRAM_URL=${VITE_INSTAGRAM_URL}
ENV VITE_TWITTER_URL=${VITE_TWITTER_URL}

COPY client-user/package.json client-user/package-lock.json ./
RUN npm ci

COPY client-user/ ./
RUN npm run build

FROM node:22.14-bookworm-slim AS runtime

WORKDIR /app/backend-admin

COPY --from=build /app/backend-admin ./
COPY --from=build /app/start-container.mjs /app/start-container.mjs
COPY --from=client-build /app/client-user/dist /app/backend-admin/client-user-dist

ENV NODE_ENV=production
ENV CLIENT_DIST_DIR=/app/backend-admin/client-user-dist
EXPOSE 4000 3000 5173

CMD ["node", "/app/start-container.mjs"]
