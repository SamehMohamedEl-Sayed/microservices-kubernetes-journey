# Installed tools & versions (validated 2026-12-11)

| Tool | Version | Source | Notes |
| --- | --- | --- | --- |
| Docker Desktop engine | 29.10.1 (WSL2, 8 CPUs, 7.7 GB RAM) | pre-installed | Auto-updated itself during setup (brief restart) |
| .NET SDK | 10.0.405 (also 10.0.302) | pre-installed | `platform/global.json`: 10.0.100 + `latestFeature` |
| kubectl | v1.36.1 | pre-installed | |
| kind | v0.33.0 | winget `Kubernetes.kind` (installed 2026-12-11) | Node image → Kubernetes **v1.37.0**, containerd 2.3.4 |
| Helm | **v4.3.3** | winget `Helm.Helm` (installed 2026-12-11) | Helm 4: `--atomic` is now `--rollback-on-failure` |
| k9s | v0.60.0 | winget `Derailed.k9s` (installed 2026-12-11) | optional |
| Node.js | v24.19.0 | pre-installed | only for the optional `scripts/serve-guide.mjs` |
| git | 2.55.0 | pre-installed | program folder is not a git repo yet |

## Container images
| Image | Use |
| --- | --- |
| postgres:17-alpine | database-per-service server (`wal_level=logical`) |
| rabbitmq:4.1-management-alpine | broker + management UI + Prometheus endpoint |
| redis:7-alpine | cache / locks |
| otel/opentelemetry-collector-contrib:0.120.0 | OTLP intake → Jaeger + Prometheus |
| jaegertracing/jaeger:2.5.0 | traces |
| prom/prometheus:v3.2.1 | metrics (remote-write receiver on) |
| grafana/grafana:11.5.2 | dashboards (Prometheus + Jaeger datasources provisioned) |
| mcr.microsoft.com/dotnet/sdk:10.0 · aspnet:10.0 | Orderly image build/runtime (Week 6 hardens these) |
| kindest/node (kind 0.33 default) | cluster nodes |
| hashicorp/http-echo:1.0 · curlimages/curl:8.11.1 | cluster smoke test |
| ghcr.io/shopify/toxiproxy:2.12.0 | Week 5 (pulled on first `-Chaos`) |

## NuGet packages (platform/)
OpenTelemetry.* 1.21.0 · Yarp.ReverseProxy 2.3.0 · Npgsql.EntityFrameworkCore.PostgreSQL 10.0.4 (11.x needs .NET 11) ·
AspNetCore.HealthChecks.NpgSql 9.0.0. Restores use nuget.org only (`platform/nuget.config`), because the machine-wide
config includes a private feed that returns 401.

## Guide libraries (vendored, offline)
marked 18.4.1 · mermaid 12.4.1: see `guide/vendor/VERSIONS.txt`.
