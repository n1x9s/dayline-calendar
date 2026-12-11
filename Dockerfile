FROM node:22-bookworm-slim AS frontend
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM golang:1.26-alpine AS backend
WORKDIR /app
COPY backend/ ./
COPY --from=frontend /app/backend/web ./web
RUN go test ./... && CGO_ENABLED=0 go build -trimpath -o /dayline .

FROM alpine:3.23
RUN apk add --no-cache ca-certificates
COPY --from=backend /dayline /usr/local/bin/dayline
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["dayline", "-addr", "0.0.0.0:8080"]
