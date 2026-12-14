# =============================================================================
#  One image for the whole monorepo
# =============================================================================
# Builds every app once; docker-compose.yml then starts each container with a
# different command (node dist/apps/<name>/main.js).
#
# For production you would rather build one small image PER APP, so each
# service is deployed on its own:
#   docker build --build-arg APP=castings-service -t action/castings-service .
#   docker run action/castings-service
# (with APP set, only that app is built and becomes the default command).

# ---- build stage: dev dependencies + TypeScript -> dist/ ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY . .
ARG APP=""
RUN if [ -n "$APP" ]; then npx nest build "$APP"; else npx nest build --all; fi

# ---- runtime stage: only production dependencies + compiled code ----
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY --from=build /app/dist ./dist
ARG APP=""
ENV APP=${APP}
USER node
# Overridden by "command:" in docker-compose.yml.
CMD ["sh", "-c", "exec node dist/apps/${APP:-api-gateway}/main.js"]
