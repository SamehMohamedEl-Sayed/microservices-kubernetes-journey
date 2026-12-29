# Microservices & Kubernetes: Progress Tracker

> Live status of the [12-week roadmap](ROADMAP.md). The mentor updates this file at the end of every session;
> the [interactive guide](index.html) keeps your personal ticks and notes in the browser.

| | |
| --- | --- |
| **Program window** | Mon 2026-12-14 → Sun 2027-03-07 |
| **Current week** | Week 0: environment ready, baseline assessment pending |
| **Next session** | [weeks/week-01/sessions/01-boundaries-and-coupling.md](weeks/week-01/sessions/01-boundaries-and-coupling.md) |
| **Overall** | 0 / 12 weeks · 0 / 36 labs |

## Setup

| Item | Status | Notes |
| --- | --- | --- |
| Program repo scaffolded | ✅ 2026-12-11 | Docs, weeks 1–12, guide, environment |
| Tools installed (kind, Helm) | ✅ 2026-12-11 | See [environment/TOOLS.md](environment/TOOLS.md) |
| Compose infra validated | ✅ 2026-12-11 | core + observability healthy; DB ownership enforced; traces (15-span, 3-service) in Jaeger; app metrics in Prometheus |
| kind cluster validated | ✅ 2026-12-11 | 3 nodes, K8s v1.37.0, zone spread + DNS smoke OK, metrics-server OK, stop/resume OK. **Paused** (nodes stopped) to free RAM |
| Week 1 starter (Orderly) builds & runs | ✅ 2026-12-11 | host (`dotnet run`) and containers (`-Apps`, gateway :8090) both place orders |
| Lab L2 bug reproduces | ✅ 2026-12-11 | 20 concurrent same-key submits → 2 orders + one 500 (expected: naive starter) |
| Interactive guide validated | ✅ 2026-12-11 | 38 docs bundled; routing, Mermaid, tracking, checkpoints, search verified |
| A00 baseline assessment | ⏳ awaiting your answers | [assessment/00-baseline.md](assessment/00-baseline.md) |

## Weeks

| Wk | Dates | Topic | Labs | Checkpoint | Milestone | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Dec 14–20 | Architecture refresher & advanced design | 0/3 | – | ADR-0001 boundaries | ⬜ next |
| 2 | Dec 21–27 | gRPC & communication patterns | 0/3 | – | gRPC with deadlines + auth | ⬜ |
| 3 | Dec 28–Jan 3 | Messaging & EDA | 0/3 | – | Outbox→RabbitMQ→Inbox, no loss | ⬜ |
| 4 | Jan 4–10 | Sagas & distributed transactions ★ | 0/3 | – | Saga survives 4 failure modes | ⬜ |
| 5 | Jan 11–17 | Resilience & failure handling | 0/3 | – | Chaos suite green | ⬜ |
| 6 | Jan 18–24 | Advanced Docker | 0/3 | – | Hardened images, one-command system | ⬜ |
| 7 | Jan 25–31 | Kubernetes architecture & core | 0/3 | – | Orderly on 3-node kind | ⬜ |
| 8 | Feb 1–7 | K8s networking, storage, Helm | 0/3 | – | `helm install orderly` | ⬜ |
| 9 | Feb 8–14 | Observability & troubleshooting | 0/3 | – | 3 incidents diagnosed | ⬜ |
| 10 | Feb 15–21 | CI/CD & production deployment | 0/3 | – | Promote + rollback drill | ⬜ |
| 11 | Feb 22–28 | Advanced distributed systems | 0/3 | – | CQRS + CDC + leader election | ⬜ |
| 12 | Mar 1–7 | Capstone: build, break, defend | 0/3 | – | Defense passed | ⬜ |

Legend: ⬜ not started · 🟦 in progress · ⏳ awaiting review · ✅ done · 🔁 rework

## Architecture decision records

| ADR | Title | Status |
| --- | --- | --- |
| [0000](docs/architecture/adr/0000-program-setup.md) | Program environment & tooling choices | ✅ accepted |
| 0001 | Orderly service boundaries & data ownership (Week 1 deliverable) | ⬜ |

## Session log

| Date | Session | Summary |
| --- | --- | --- |
| 2026-12-11 | Setup | Repo, curriculum, guide, Compose + kind environment, Orderly starter built and validated |
