# Stage 1: Build the Rust API with offline SQLx metadata
FROM rust:1.86-slim-bookworm AS builder

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    pkg-config \
    libssl-dev \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY Cargo.toml Cargo.lock ./
COPY .sqlx ./.sqlx
COPY migrations ./migrations
COPY src ./src

ENV SQLX_OFFLINE=true
RUN cargo build --release --locked

# Stage 2: Minimal runtime image with CA certificates for TiDB Cloud TLS
FROM debian:bookworm-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && useradd -r -u 10001 -m stoa

WORKDIR /app
COPY --from=builder /app/target/release/stoa-api /app/stoa-api

USER stoa
ENV API_HOST=0.0.0.0
ENV RUST_LOG=stoa_api=info,tower_http=info
EXPOSE 8080

CMD ["/app/stoa-api"]
