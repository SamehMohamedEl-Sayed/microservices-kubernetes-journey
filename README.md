<div align="center">

# ⎈ Microservices & Kubernetes Engineering

### From *implementing* microservices to *architecting, operating and troubleshooting* them: 12 weeks, hands-on

**.NET 10 · gRPC · RabbitMQ · Sagas · Polly v8 · Postgres · Redis · Docker · Kubernetes (kind) · Helm · Gateway API · OpenTelemetry · Prometheus · Grafana · CI/CD**

[Interactive guide](index.html) · [Roadmap](ROADMAP.md) · [Progress](PROGRESS.md) · [Week 1](weeks/week-01/README.md) · [Trade-offs](docs/trade-offs.md) · [Environment](environment/README.md) · [Resources](RESOURCES.md)

</div>

---

## Why this track
Building a service that calls another service is easy. Keeping 6 of them **consistent** through crashes, duplicate
messages, partitions, bad deploys and 3 a.m. incidents is the job. This program targets the second part: internals,
failure modes, trade-offs, and **evidence** (chaos tests, traces, drills) that a design holds.

It is a sibling of the AI Engineering program ([ai-engineering-journey](https://github.com/SamehMohamedEl-Sayed/ai-engineering-journey)), with the same method and the same
mentor-driven rhythm, but fully independent: own folder, own ports, own containers, own cluster.

## Start here
```powershell
git clone https://github.com/SamehMohamedEl-Sayed/microservices-kubernetes-journey.git
cd microservices-kubernetes-journey
scripts\setup.ps1          # idempotent: tools, .env, build, guide bundle
scripts\infra-up.ps1       # postgres · rabbitmq · redis
scripts\verify-env.ps1     # everything green?
scripts\open-guide.ps1     # interactive guide in your browser
```
Then: [assessment/00-baseline.md](assessment/00-baseline.md) → [Week 1, Session 1](weeks/week-01/sessions/01-boundaries-and-coupling.md).

## The 12 weeks
| Phase | Week | Topic | Milestone |
| --- | --- | --- | --- |
| 1 Architecture | 1 | Refresher → coupling, PACELC, idempotency | ADR-0001 boundaries; idempotent orders |
| 2 Communication | 2 | gRPC & communication patterns | gRPC with deadlines + auth |
| | 3 | Messaging & EDA | Outbox → RabbitMQ → Inbox, zero loss |
| 3 Reliability | 4 | **Sagas & distributed transactions** ★ | Saga survives 6 failure modes |
| | 5 | **Resilience & complex failures** | Chaos suite green |
| 4 Platform | 6 | Advanced Docker | Hardened images, one-command system |
| | 7 | Kubernetes architecture & core | Orderly on 3-node kind |
| | 8 | K8s networking, storage, Helm, delivery | `helm install orderly` |
| 5 Production | 9 | Observability & troubleshooting | 3 incidents diagnosed from telemetry |
| | 10 | CI/CD & production deployment | Promote by digest + rollback drill |
| 6 Mastery | 11 | CQRS, CDC, caching, leader election, HA/DR | Read model via CDC |
| | 12 | Capstone: build, break, defend | Architecture defense |

## Repository layout
```
├── index.html · guide/            interactive guide (Markdown bundled into guide/content.js)
├── README.md · ROADMAP.md · PROGRESS.md · RESOURCES.md · CLAUDE.md (mentor instructions)
├── assessment/                    baseline + later checkpoints
├── weeks/week-01 … week-12/       each: README (concepts, labs, interview, completion) + sessions/
├── platform/                      Orderly: the cumulative .NET 10 system
├── labs/                          isolated experiments
├── capstone/                      Week 12 clean rebuild
├── docs/                          ADRs, trade-offs, deep dives per area
├── diagrams/                      Mermaid architecture diagrams
├── environment/                   docker-compose, postgres init, observability config, kind cluster, PORTS.md
└── scripts/                       setup, infra-up/down, cluster-up/down, verify-env, build/open guide, lab helpers
```

## Daily commands
| Do | Command |
| --- | --- |
| Start core infra / + observability | `scripts\infra-up.ps1` / `scripts\infra-up.ps1 -Observability` |
| Whole system in containers | `scripts\infra-up.ps1 -Apps -Observability` |
| Stop (keep data) / wipe | `scripts\infra-down.ps1` / `scripts\infra-down.ps1 -Purge` |
| Kubernetes cluster up / stop / delete | `scripts\cluster-up.ps1` / `scripts\cluster-down.ps1` / `scripts\cluster-down.ps1 -Delete` |
| Health check everything | `scripts\verify-env.ps1` |
| Rebuild guide after editing Markdown | `scripts\build-guide.ps1` |
