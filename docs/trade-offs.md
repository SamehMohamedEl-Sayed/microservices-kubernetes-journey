# Trade-off reference

Quick, opinionated comparisons used across the program. Each ends with a **default** for Orderly and the
signal that would make you choose the other side.

## REST vs gRPC
| | REST/JSON | gRPC/Protobuf |
| --- | --- | --- |
| Contract | OpenAPI (often after the fact) | `.proto` first, codegen both sides |
| Wire | Text, HTTP/1.1 or 2 | Binary, HTTP/2 streams, trailers |
| Streaming | SSE / WebSockets bolted on | 4 native call types |
| Browser / 3rd parties | Native | Needs gRPC-Web or JSON transcoding |
| Load balancing | Any L4/L7 | Needs L7 or client-side LB (long-lived connections) |
| Debuggability | curl, logs | grpcurl, reflection, binary payloads |
**Default:** REST at the edge, gRPC for internal synchronous queries. **Flip when** consumers are external or polyglot without codegen.

## Synchronous vs asynchronous communication
| | Sync (HTTP/gRPC) | Async (messaging) |
| --- | --- | --- |
| Coupling | Temporal: both must be up | Decoupled in time |
| Latency to answer | Immediate | Eventually; needs status polling/push |
| Failure handling | Caller handles now | Broker buffers; retries/DLQ |
| Consistency | Easier read-your-writes | Eventual by default |
| Ops cost | Low | Broker, monitoring, poison handling |
**Default:** queries sync, state changes that cross services async. **Flip when** the user must have the answer in the same request (and can tolerate the coupling).

## Saga choreography vs orchestration
See [Week 4](../weeks/week-04/README.md#choreography-vs-orchestration).
**Default:** orchestration for checkout (≥ 4 steps, needs timeouts and audit). **Flip when** 2–3 steps, owned by independent teams, stable flow.

## RabbitMQ vs Kafka
| | RabbitMQ | Kafka |
| --- | --- | --- |
| Model | Smart broker: exchanges route to queues; message deleted on ack | Distributed log; consumers track offsets |
| Ordering | Per queue (lost with competing consumers) | Per partition |
| Replay | No (Streams: yes) | Yes, by retention |
| Per-message features | TTL, priorities, DLX, delayed retry | Minimal; build in consumers |
| Throughput | 10⁴–10⁵ msg/s typical | 10⁶+ msg/s |
| Ops | Simple single cluster | Heavier (KRaft now, no ZooKeeper) |
**Default:** RabbitMQ for commands and business events between services. **Flip when** you need replay, event streaming analytics, or very high throughput with ordered partitions.

## Retry vs circuit breaker
Retry handles **brief** transient faults for **one** call. Circuit breaker protects the **system** from a dependency
that is **persistently** failing, by failing fast. They compose: retry *inside* the breaker's view so that repeated
failures trip it, with a total timeout outside both. Retry alone during an outage = load amplification.
**Default:** both, plus timeouts, on every remote dependency; retry only idempotent operations.

## Kubernetes Deployment vs StatefulSet
| | Deployment | StatefulSet |
| --- | --- | --- |
| Pod identity | Random names, interchangeable | Stable ordinal names + DNS |
| Storage | Shared or none | Per-pod PVC that follows the identity |
| Rollout | Parallel, surge | Ordered, one at a time (by default) |
| Node failure | Replaced quickly elsewhere | Not replaced until the old pod is confirmed gone |
**Default:** Deployment for every Orderly service; StatefulSet (or an operator) for Postgres/RabbitMQ in learning environments.

## Docker Compose vs Kubernetes
| | Compose | Kubernetes |
| --- | --- | --- |
| Scope | One host | Cluster |
| Self-healing | `restart:` policy only | Reconciliation, rescheduling, probes |
| Scaling | Manual replicas | HPA, cluster autoscaler |
| Networking | Bridge + DNS | CNI, Services, Gateway API, NetworkPolicies |
| Rollouts | Recreate | Rolling/canary/blue-green |
| Cost of entry | Minutes | Days to weeks to operate well |
**Default:** Compose for inner-loop dev and integration tests; Kubernetes for anything shared or production.

## API gateway vs Ingress / Gateway API
Ingress / Gateway API are **Kubernetes traffic-routing APIs** implemented by a controller (Envoy, Traefik, NGINX…):
TLS, host/path routing, weights. An **API gateway** (YARP, Kong, APIM) adds application concerns: authN/Z policies,
aggregation, transformations, per-consumer quotas, developer portal. They often coexist: Gateway API at the cluster
edge → YARP/APIM for API concerns. **Default:** Gateway API for edge routing + YARP while it earns its keep.

## CQRS vs traditional CRUD
CRUD: one model for reads and writes, strong read-after-write, simplest. CQRS: separate models; reads scale and
shape independently, but reads are eventually consistent and you operate projections.
**Default:** CRUD per service; CQRS only for Order History/search where read shape and load differ. Event sourcing only where the audit trail *is* the requirement.

## Modular monolith vs microservices (the question behind all of these)
If teams are few, domain boundaries are unclear, or you can't yet operate the platform (observability, CI/CD,
on-call), a modular monolith with enforced module boundaries wins. Microservices buy **independent deployability and
scaling per team** at the price of every topic in this program.
