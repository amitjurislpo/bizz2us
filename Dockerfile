# syntax=docker/dockerfile:1.7
# One image recipe for both apps. Build with: --build-arg APP=web  (or APP=admin)
# Used for AWS Lightsail container services (see deploy/aws/README.md).

ARG NODE_IMAGE=node:22-bookworm-slim

FROM ${NODE_IMAGE} AS build
ARG APP
RUN test "$APP" = "web" || test "$APP" = "admin" || (echo "APP must be web or admin" && exit 1)
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1 \
    BUILD_STANDALONE=1
RUN corepack enable
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
# Non-secret values that Next.js bakes into the build.
ARG SITE_URL=""
# "true" lets search engines index the website; anything else keeps them out.
ARG ALLOW_INDEXING=""
ARG NEXT_PUBLIC_WHATSAPP_NUMBER=""
ENV SITE_URL=${SITE_URL} \
    ALLOW_INDEXING=${ALLOW_INDEXING} \
    NEXT_PUBLIC_WHATSAPP_NUMBER=${NEXT_PUBLIC_WHATSAPP_NUMBER}
RUN pnpm exec turbo run build --filter=@juris/${APP}
# Standalone server + the static files it does not copy itself.
RUN mkdir -p /out \
  && cp -r apps/${APP}/.next/standalone/. /out/ \
  && mkdir -p /out/apps/${APP}/.next \
  && cp -r apps/${APP}/.next/static /out/apps/${APP}/.next/static \
  && if [ -d apps/${APP}/public ]; then cp -r apps/${APP}/public /out/apps/${APP}/public; fi \
  && cp deploy/aws/start.mjs /out/start.mjs

FROM ${NODE_IMAGE} AS runtime
ARG APP
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    APP=${APP} \
    PORT=8080 \
    HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 8080
CMD ["node", "start.mjs"]
