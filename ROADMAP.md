# Microservices & Kubernetes Engineering: 12-Week Roadmap

> Source of truth for the program. The [interactive guide](index.html) and [PROGRESS.md](PROGRESS.md) follow this file.
> **Window:** Mon 2026-12-14 → Sun 2027-03-07 (12 weeks) · **Budget:** ~10 h/week (runs alongside the AI Engineering track)

## Who this is for

A Lead .NET engineer who has **shipped** microservices and now wants to **architect, operate, troubleshoot and scale**
them: someone who can explain *why* the outbox exists, *what* the kubelet does when a probe fails, and *how* to prove a
saga recovers. Beginner material is skipped. Every week assumes the previous one.

## Outcomes (what you can do in March)

1. Decompose a domain into services and **defend** the boundaries, data ownership and consistency model.
2. Choose REST, gRPC or messaging per interaction, and implement each with deadlines, auth and failure handling.
3. Build reliable messaging with RabbitMQ: confirms, acks, DLQs, Outbox/Inbox, idempotent consumers, versioned contracts.
4. Implement orchestrated and choreographed **sagas** with compensation, timeouts and reconciliation.
5. Apply resilience patterns with `Microsoft.Extensions.Resilience` / Polly v8, and **prove** them with fault injection.
6. Produce small, secure, observable container images; diagnose container problems from first principles.
7. Explain the Kubernetes control loop end to end, and run the whole system on a local multi-node cluster.
8. Operate K8s networking: DNS, Services, Gateway API / Ingress, NetworkPolicies, storage, HPA, RBAC, Helm.
9. Trace a request across 5 services with OpenTelemetry, define SLOs, and troubleshoot from metrics → traces → logs.
10. Ship with CI/CD: image pipeline, scanning, Helm releases, environment promotion, rollback.
11. Reason about CQRS, event sourcing, CDC, caching, leader election, HA/DR, and know when **not** to use them.
12. Present and defend a capstone architecture under failure.

## Method (every topic)

| Step | What | Where |
| --- | --- | --- |
| 1 | Concise concept, no basics | `weeks/week-NN/README.md` |
| 2 | Internal mechanics (how it actually works) | week README + `docs/` deep dives |
| 3 | Architecture + sequence diagrams (Mermaid) | week README, `diagrams/` |
| 4 | Real-world use cases & trade-offs | [docs/trade-offs.md](docs/trade-offs.md) |
| 5 | .NET implementation | `platform/` (cumulative system) |
| 6 | Small working example | `labs/` (isolated experiments) |
| 7 | Failure scenarios / fault injection | every week has a **Break it** lab |
| 8 | Hands-on exercises | week README → *Labs* |
| 9 | Interview-level questions | week README → *Interview* |
| 10 | Knowledge checkpoint | guide → *Checkpoints* + mentor review |

**Weekly rhythm (~10 h):** Learn 3 h · Build 5 h · Break & observe 1.5 h · Checkpoint & notes 0.5 h.
Each week ends with a **milestone review** with the mentor (you explain, the mentor challenges).

## The running system: *Orderly*

One cumulative codebase in [`platform/`](platform) grows every week. Week 12 rebuilds it cleanly in [`capstone/`](capstone).

```mermaid
flowchart LR
    C[Client] --> GW[Gateway<br/>YARP]
    GW -->|REST| ORD[Ordering<br/>saga orchestrator]
    GW -->|REST| CAT[Catalog]
    ORD -->|gRPC| CAT
    ORD -->|gRPC| INV[Inventory]
    ORD <-->|RabbitMQ| PAY[Payment]
    ORD -->|events| NOT[Notification]
    CAT --- CDB[(catalog db)]
    ORD --- ODB[(ordering db)]
    INV --- IDB[(inventory db)]
    PAY --- PDB[(payment db)]
    CAT -.cache.- R[(Redis)]
```

| Week | Orderly gains |
| --- | --- |
| 1 | Gateway + Catalog + Ordering, DB-per-service, idempotent `POST /orders` |
| 2 | gRPC Catalog/Inventory contracts, deadlines, streaming stock feed, mTLS/JWT service auth |
| 3 | RabbitMQ events, Outbox/Inbox, DLQ, contract versioning |
| 4 | Order saga (orchestrated) + choreographed variant, compensation, timeouts, reconciliation job |
| 5 | Resilience pipelines, rate limiting, distributed lock, chaos tests |
| 6 | Production Dockerfiles, Compose for the whole system, image hardening |
| 7 | Everything on kind: Deployments, StatefulSets, probes, config, resources |
| 8 | Gateway API/Ingress, NetworkPolicies, PVCs, Helm chart, HPA, rollouts, RBAC |
| 9 | OpenTelemetry traces/metrics/logs, Prometheus, Grafana, Jaeger, SLOs & alerts |
| 10 | Azure DevOps / GitHub Actions pipeline, scanning, Helm-based promotion & rollback |
| 11 | CQRS read model, CDC (Debezium) or event-sourced aggregate, Redis caching, leader election |
| 12 | Capstone rebuild, chaos day, architecture defense |

---

## Phase 1 · Advanced microservices architecture

### Week 0 (before Dec 14, ~1 h): baseline assessment
[assessment/00-baseline.md](assessment/00-baseline.md) calibrates which topics are compressed vs expanded.

### Week 1 · Architecture refresher → advanced design (Dec 14–20)
**Refresh (fast):** principles, bounded contexts, DB-per-service, gateway, sync vs async.
**Go deep:** coupling types (temporal, deployment, data, semantic), cohesion metrics; distributed-systems fallacies
in practice; CAP vs PACELC and what your Postgres/RabbitMQ/Redis choices actually give you; consistency anomalies;
idempotency keys and dedup storage; designing boundaries that degrade gracefully.
**Build:** Orderly skeleton, idempotent order creation under concurrency. **Break it:** duplicate submits, Catalog down.
**Milestone:** you can defend Orderly's service boundaries and data ownership on one page (ADR-0001).

## Phase 2 · Inter-service communication

### Week 2 · gRPC and communication patterns (Dec 21–27)
HTTP/2 framing and multiplexing; Protobuf wire format & compatibility rules; unary / server / client / bidi
streaming; `Grpc.AspNetCore`, client factory, interceptors; deadlines vs cancellation propagation; retries & hedging
in gRPC service config; status codes and rich errors; JWT and mTLS service-to-service auth; load balancing gRPC
(why L4 breaks it); gRPC-JSON transcoding; decision matrix REST vs gRPC vs messaging.
**Milestone:** Ordering → Catalog/Inventory over gRPC with deadlines, auth and a streaming stock feed.

### Week 3 · Messaging & event-driven architecture (Dec 28–Jan 3)
AMQP 0-9-1 model; exchange types and routing; quorum vs classic queues, streams; prefetch & competing consumers;
publisher confirms, mandatory/returns; ack/nack/requeue; delivery semantics and why "exactly-once" is a lie you
approximate; retry topologies (delayed retry, DLX, parking lot); Outbox (polling vs log-tailing) and Inbox; event
vs command vs document messages; contract evolution; MassTransit vs raw client (and licensing note); RabbitMQ vs Kafka.
**Milestone:** Order events flow via Outbox → RabbitMQ → Inbox with zero loss under broker restart.

## Phase 3 · Distributed transactions & reliability

### Week 4 · Sagas and distributed transactions ★ priority (Jan 4–10)
Why ACID stops at the service boundary; 2PC/XA mechanics and failure modes (blocking coordinator); saga theory
(Garcia-Molina), semantic locks, countermeasures (pivot transactions, retriable vs compensatable steps); orchestration
vs choreography; saga state persistence & concurrency (optimistic, versioning); timeouts and deadlines as messages;
duplicate and out-of-order events; reconciliation & repair jobs; observability of long-running flows.
**Milestone:** Place-order saga survives: payment decline, inventory timeout, duplicate events, orchestrator crash mid-flight.

### Week 5 · Resilience & complex failure handling (Jan 11–17)
Per pattern → problem · internals · when · when NOT · production failure · .NET impl · how to verify:
timeouts, retry (exponential + decorrelated jitter, retry budgets), circuit breaker (state machine, sampling),
bulkhead/concurrency limiter, rate limiting (token bucket/sliding window, server & client side), hedging, fallback &
graceful degradation; cascading failure & retry storms; partitions; broker/DB outages; poison messages; distributed
locks (Redis/Redlock critique, Postgres advisory locks, fencing tokens); races (lost update, write skew).
**Milestone:** chaos test suite (Toxiproxy) proving each pattern; a resilience ADR per dependency.

## Phase 4 · Containers and Kubernetes

### Week 6 · Advanced Docker (Jan 18–24)
containerd/runc, namespaces & cgroups v2; image layers, cache, BuildKit, multi-stage .NET (chiseled, AOT trade-offs);
SBOM & provenance; bridge networking, DNS, port publishing; volumes vs bind mounts; Compose profiles, healthchecks &
`depends_on` conditions; rootless/non-root, read-only FS, capabilities; resource limits & .NET GC in containers;
troubleshooting (exec, logs, inspect, `nsenter`, debug sidecars).
**Milestone:** all Orderly images < 120 MB, non-root, scanned clean of criticals; full system via one Compose command.

### Week 7 · Kubernetes architecture & core objects (Jan 25–31)
Declarative API & reconciliation loops; API server (authn/authz/admission), etcd, scheduler (filter/score),
controller manager, kubelet, container runtime, kube-proxy; Pods, ReplicaSets, Deployments, StatefulSets, Jobs;
Services & EndpointSlices; namespaces; ConfigMaps/Secrets (and why Secrets aren't secret); labels/selectors; QoS from
requests/limits; probes and their failure semantics; graceful shutdown (preStop, SIGTERM, terminationGracePeriod).
**Milestone:** Orderly + Postgres/RabbitMQ/Redis on a 3-node kind cluster; you can narrate what happens when a node dies.

### Week 8 · Kubernetes networking, storage & delivery (Feb 1–7)
Pod network model & CNI; Service VIPs (iptables/IPVS/nftables); CoreDNS; Ingress (and the ingress-nginx retirement)
vs **Gateway API**; gateway inside vs at the edge; NetworkPolicies (default-deny); PV/PVC/StorageClass, StatefulSet
volume claims; Helm (templating, values, hooks, library charts, OCI); HPA (metrics pipeline), PDBs; rolling, blue/green,
canary; RBAC, ServiceAccounts, Pod Security Standards.
**Milestone:** `helm install orderly` → working system behind Gateway API, default-deny policies, HPA scaling under load.

## Phase 5 · Production engineering

### Week 9 · Observability & troubleshooting (Feb 8–14)
OpenTelemetry SDK + Collector pipelines; W3C trace context through HTTP, gRPC **and RabbitMQ**; span links for
async; structured logs with trace correlation; RED/USE metrics, histograms & exemplars; Prometheus scraping, PromQL;
Grafana dashboards; Jaeger; log aggregation (Loki or your ELK); health checks vs readiness; SLIs, SLOs, error budgets,
burn-rate alerts; incident drills.
**Milestone:** 3 injected incidents diagnosed from dashboards/traces alone, each with a short postmortem.

### Week 10 · CI/CD and production deployment (Feb 15–21)
Pipeline design (build once, promote many); test pyramid for services incl. Testcontainers & contract tests (Pact);
image tagging/digests; registries; Trivy/Grype scanning, SBOM, signing (cosign); Helm-based releases, values per env;
config & secrets (External Secrets / SOPS, Key Vault); promotion & approvals; rollback strategies; GitOps (Argo CD)
vs push pipelines; IaC fundamentals (Terraform/Bicep) for an AKS-shaped target.
**Milestone:** commit → tested, scanned image → deployed to `dev` namespace → promoted to `prod` namespace → rollback drill.

## Phase 6 · Advanced distributed systems & capstone

### Week 11 · Advanced distributed systems (Feb 22–28)
CQRS (and when CRUD wins); event sourcing (streams, snapshots, projections, upcasting); CDC with Debezium; caching
strategies, invalidation, stampede protection, HybridCache; consistency models (linearizable → eventual, read-your-writes);
multi-tenancy (silo/pool/bridge, noisy neighbours); distributed scheduling; leader election (K8s Lease); HA & DR
(RPO/RTO, backups, Postgres replication); performance & load testing (k6).
**Milestone:** CQRS read model fed by CDC or events; leader-elected reconciliation job; k6 report with bottleneck analysis.

### Week 12 · Capstone: build, break, defend (Mar 1–7)
Rebuild Orderly cleanly in `capstone/` from your ADRs: gateway, ≥4 services, REST+gRPC, RabbitMQ, Postgres per
service, Redis, orchestrated saga, outbox, resilience, Docker, Helm on kind, OTel + Prometheus + Grafana, CI/CD.
**Chaos day:** kill pods, partition the broker, slow the DB, poison a queue, roll out a bad version; show detection,
containment, recovery. **Defense:** 30-min architecture review with the mentor acting as a principal engineer.

---

## Assessment & completion

| Gate | Evidence |
| --- | --- |
| Weekly | Labs pass their completion criteria · checkpoint ≥ 80% · milestone review done |
| Mid-program (end W5) | Saga + resilience demo under injected faults |
| Final (W12) | Capstone runs from `helm install`; chaos day recovered; architecture defense passed |

Legend used in [PROGRESS.md](PROGRESS.md): ⬜ not started · 🟦 in progress · ⏳ awaiting review · ✅ done · 🔁 rework
