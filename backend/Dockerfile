# syntax=docker/dockerfile:1

# ---------- build ----------
FROM golang:1.23-alpine AS build

WORKDIR /src

# Dependencies are cached separately from application source.
COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build \
    -trimpath \
    -ldflags="-s -w" \
    -o /out/senga-api ./cmd/server

# ---------- runtime ----------
FROM alpine:3.20

RUN apk add --no-cache ca-certificates tzdata \
    && addgroup -S app \
    && adduser -S app -G app

WORKDIR /app

COPY --from=build /out/senga-api ./senga-api

RUN mkdir -p uploads/images \
    && chown -R app:app /app

USER app

ENV PORT=8080 \
    APP_ENV=production \
    AUTO_MIGRATE=false

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=4s --start-period=20s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT}/health" >/dev/null || exit 1

CMD ["./senga-api"]
