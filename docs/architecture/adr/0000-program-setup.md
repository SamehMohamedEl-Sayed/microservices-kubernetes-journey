# ADR-0000: Program environment and tooling choices

- **Status:** accepted · **Date:** 2026-12-11

## Context
A 12-week program running on one Windows 11 workstation (Docker Desktop on WSL2, ~7.7 GB RAM for Docker) in parallel
with the AI Engineering program, which already uses ports 5432/6379/5672/15672/6006/4317/9090. Everything must be
free/OSS, offline-capable, and must not touch the AI Engineering environment.

## Decisions
| Area | Choice | Why | Revisit when |
| --- | --- | --- | --- |
| Runtime | **.NET 10 (LTS)**, SDK 10.0.4xx | LTS through Nov 2028; .NET 11 (STS) not installed and offers little for this program | Capstone, if a .NET 11 feature earns it |
| Local K8s | **kind** 0.33, 3 nodes (1 CP + 2 workers with zone labels) | Multi-node (scheduling, node death, spreading) at low RAM; same image for CI; disposable | Need LoadBalancer IPs → cloud-provider-kind |
| Helm | **Helm 4** (winget, 4.3) | De-facto packaging; Helm 4 renamed `--atomic` → `--rollback-on-failure`, adds server-side apply; v2 charts unchanged | – |
| Edge (W8) | **Gateway API** (Envoy Gateway or Traefik) | ingress-nginx retired (EOL Mar 2026); Gateway API is the successor | – |
| Gateway | **YARP** | .NET-native, config + code extensibility | If it only routes → replace by Gateway API |
| DB | **Postgres 17**, one server, **database + login per service** | DB-per-service *ownership* at dev cost; `wal_level=logical` ready for CDC | Never in prod: per-service servers/managed instances |
| Broker | **RabbitMQ 4.1** (quorum queues) | Matches your production background; teaches routing/acks; raw client first | Kafka comparison in W3/W11 |
| Messaging library | raw **RabbitMQ.Client 7** first, framework decision in ADR-0003 | MassTransit v9 is commercial; see the mechanics before abstracting | W4 |
| Resilience | **Microsoft.Extensions.Resilience / Polly v8** | Current Microsoft-recommended stack | – |
| Observability | **OpenTelemetry → Collector → Jaeger + Prometheus + Grafana** | Vendor-neutral; Collector pipeline is the transferable skill | W9 adds logs (Loki or your ELK) |
| Ports | Offset range (15432, 16379, 5673/15673, 16686, 14317/8, 19090, 3300, 8080-8082/8090, 8880/8443) | Coexist with the AI Engineering stack | – |
| Scripts | **PowerShell** (5.1-compatible) | Windows host; Bash available but optional | – |
| Guide | Static `index.html` + Markdown bundled into `guide/content.js` by `scripts/build-guide.ps1` | Works from `file://` (no server, no CORS); Markdown stays the source of truth | – |

## Consequences
- RAM is the constraint: run Compose infra **or** the kind cluster with infra inside it, not both at full size,
  while the AI Engineering stack is up. Scripts make each start/stop in one command.
- One Postgres server is a shared failure domain; that's acceptable locally and called out in ADR-0001.
