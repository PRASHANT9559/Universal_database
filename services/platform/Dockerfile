FROM node:24-bookworm-slim
WORKDIR /app/services/platform
COPY --chown=node:node services/platform/package*.json ./
RUN --mount=type=secret,id=npm_ca \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi; \
    npm ci --omit=dev --ignore-scripts --no-audit --no-fund \
    && mkdir -p /data /policy && chown node:node /data /policy
COPY --chown=node:node apps/desktop/src/types/generated/databaseTypes.ts /app/apps/desktop/src/types/generated/databaseTypes.ts
COPY --chown=node:node services/platform/*.js ./
COPY --chown=node:node services/platform/public ./public
ENV UD_DATA=/data UD_POLICY_DIR=/policy UD_HOST=0.0.0.0
USER node
EXPOSE 4226
CMD ["node","server.js"]
