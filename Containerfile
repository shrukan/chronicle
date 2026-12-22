# --------------------------------------------------------------------------- #
# Node Build Image
# Description: Build environment for the TypeScript workspaces (engine, tools,
# frontend). Runs the same Taskfile tasks as local development.
# --------------------------------------------------------------------------- #
# Image versions are written out in FROM: Dependabot does not update versions held in an ARG.
#
# Builds run on the build machine's own platform: the output is plain web files, so images for
# other platforms (e.g. arm64) don't need an emulated build.
FROM --platform=$BUILDPLATFORM docker.io/library/node:24.15.0-trixie AS node-toolchain

RUN npm install -g @go-task/cli@3.50.0

WORKDIR /src

# --------------------------------------------------------------------------- #
# Frontend Build Image
# Description: Installs dependencies and builds the PWA (incl. the content the
# app serves) into /out.
# --------------------------------------------------------------------------- #
FROM node-toolchain AS build-frontend

# Workspace manifests first, so dependency installation is cached separately.
COPY package.json package-lock.json Taskfile.yml tsconfig.base.json ./
COPY engine/package.json engine/
COPY tools/e2e/package.json tools/e2e/
COPY tools/story-tester/package.json tools/story-tester/
COPY frontend/package.json frontend/
RUN --mount=type=cache,target=/root/.npm \
  task deps:install CI=true

COPY engine engine
COPY frontend frontend
COPY content content
COPY CHANGELOG.md ./
RUN task frontend:build CI=true OUTPUT_DIR=/out

# --------------------------------------------------------------------------- #
# Runtime Image
# Description: Static files served by unprivileged nginx on port 8080. HTTPS is
# expected to be terminated by a reverse proxy (needed for the service worker).
# --------------------------------------------------------------------------- #
FROM docker.io/nginxinc/nginx-unprivileged:1.29-alpine AS runtime

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build-frontend /out/browser /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
