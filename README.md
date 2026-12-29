# Microservices and Kubernetes Journey

[![build](https://github.com/SamehMohamedEl-Sayed/microservices-kubernetes-journey/actions/workflows/build.yaml/badge.svg)](https://github.com/SamehMohamedEl-Sayed/microservices-kubernetes-journey/actions/workflows/build.yaml)
[![.NET 10](https://img.shields.io/badge/.NET-10-512BD4)](https://dotnet.microsoft.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A 12-week lab program on running .NET microservices in production conditions. One
system, an order platform called Orderly, grows each week: idempotency, gRPC,
messaging, sagas, resilience, Kubernetes, observability and delivery.

Each week is planned to add a mechanism, break it on purpose and record the result. The
starting code contains known faults, such as a race in the idempotency check, because
finding and fixing them is part of the labs.

[Roadmap](ROADMAP.md) | [Progress](PROGRESS.md) | [Week 1](weeks/week-01/README.md) | [Trade-offs](docs/trade-offs.md) | [Architecture diagrams](diagrams/orderly-architecture.md) | [Reading list](RESOURCES.md)

## Status

The environment and the Week 1 starting system are in place. The labs are not done
yet; [PROGRESS.md](PROGRESS.md) is the source of truth.

## What runs today

```mermaid
flowchart LR
    Client --> GW["Gateway<br/>YARP"]
    GW --> ORD["Ordering API"]
    GW --> CAT["Catalog API"]
    ORD -->|"REST, one call per line"| CAT
    ORD --> ODB[("ordering db")]
    CAT --> CDB[("catalog db")]
```

| Service | Responsibility |
| --- | --- |
| Gateway | Routes `/catalog` and `/ordering` to the services |
| Catalog API | Owns products and prices |
| Ordering API | Places orders and stores idempotency keys |

Catalog and Ordering each own a PostgreSQL database. All three services expose live
and ready health checks and send OpenTelemetry data. The [target architecture](diagrams/orderly-architecture.md) adds
inventory, payment and notification services with RabbitMQ between them.

## Run it

You need Windows with PowerShell, the .NET 10 SDK and Docker Desktop.

```powershell
git clone https://github.com/SamehMohamedEl-Sayed/microservices-kubernetes-journey.git
cd microservices-kubernetes-journey
scripts\setup.ps1             # installs missing tools, creates .env, builds the solution
scripts\infra-up.ps1 -Apps    # databases, broker and all three services
scripts\verify-env.ps1        # checks that everything is healthy
```

Place an order through the gateway:

```powershell
scripts\lab-w1-place-order.ps1 -Gateway http://localhost:8090
```

`scripts\lab-w1-duplicate-submit.ps1` takes the same `-Gateway` argument. It sends one
order 20 times at once and shows how the first idempotency check creates duplicates.

The repository also includes an interactive guide. Open it with
`scripts\open-guide.ps1`.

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

```text
platform/       Orderly, the .NET 10 system that grows every week
weeks/          Concepts, labs and completion criteria for each week
labs/           Experiments that isolate one mechanism
docs/           Architecture decisions, trade-offs and deep dives
diagrams/       Architecture diagrams
environment/    Docker Compose, observability and kind cluster configuration
scripts/        Setup, infrastructure, cluster and lab commands
guide/          Interactive guide generated from the Markdown files
capstone/       Reserved for the Week 12 rebuild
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

## Related work

[AIAgent](https://github.com/SamehMohamedEl-Sayed/AIAgent) applies the outbox,
resilience and observability patterns in a larger codebase.

## License

[MIT](LICENSE)
