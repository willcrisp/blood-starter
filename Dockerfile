# syntax=docker/dockerfile:1
# Builds the page and the server, and puts them in a small image.
#   docker build -t starter .
#   docker run -p 7777:7777 starter

FROM debian:trixie-slim AS build
# The page needs Clang 19 or newer and wasm-ld.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl git clang-19 lld-19 libc6-dev \
 && ln -s /usr/bin/wasm-ld-19 /usr/local/bin/wasm-ld \
 && ln -s /usr/bin/clang-19 /usr/local/bin/clang \
 && ln -s /usr/bin/ld.lld-19 /usr/local/bin/ld.lld
ARG BLOOD_VERSION=0.0.19
RUN curl -fsSL --retry 5 -o /tmp/install.sh "https://github.com/anomalyco/blood/raw/v${BLOOD_VERSION}/tools/install/install.sh" \
 && sh /tmp/install.sh --version "${BLOOD_VERSION}"
# So that it runs on any 64-bit PC. Without this, Blood builds for Intel Haswell, AMD Zen, or newer.
ENV BLOOD_CPU=generic
WORKDIR /src
COPY . .
RUN scripts/build.sh

# The same Debian as above, because the server uses its libc.
FROM debian:trixie-slim
COPY --from=build /src/build/server /app/server
COPY --from=build /src/build/web /app/web
# Runs are saved in /data. Without a volume there, they are gone with the container.
ENV ADDRESS=0.0.0.0:7777 WEB=/app/web DATA=/data
EXPOSE 7777
CMD ["/app/server"]
