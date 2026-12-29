# Week 2 · gRPC and communication patterns

**Dates:** Dec 21–27 · **Phase:** 2 Inter-service communication · **Builds on:** W1 coupling map & idempotency

## 🎯 Outcomes
1. Explain what HTTP/2 and Protobuf do on the wire, and why that changes load balancing and evolution rules.
2. Implement all four gRPC call types in ASP.NET Core, with deadlines that **propagate** across hops.
3. Secure service-to-service calls (JWT client credentials or mTLS) and know the trade-off.
4. Choose REST vs gRPC vs messaging per interaction, with a written rationale.

## 🧠 Go deep

### HTTP/2 and gRPC on the wire
- One TCP connection, many **streams**; frames (HEADERS, DATA, RST_STREAM, GOAWAY); HPACK header compression.
- A gRPC call = HTTP/2 POST `/{package.Service}/{Method}`, `content-type: application/grpc`, length-prefixed
  protobuf messages, status in **trailers** (`grpc-status`, `grpc-message`).
- **Consequence:** L4 load balancers (K8s ClusterIP!) balance *connections*, not calls → one pod gets all traffic.
  Fixes: client-side LB (`dns:///` + `round_robin`), L7 proxy, or service mesh (Week 8).

### Protobuf compatibility rules (the contract is the field *number*)
| Safe | Breaking |
| --- | --- |
| Add a field (new number) | Change a field's number or type |
| Remove a field **and `reserved` its number/name** | Reuse a removed number |
| Rename a field (wire uses numbers; JSON transcoding doesn't!) | Change `optional` ↔ `repeated` semantics |
| Add enum value (handle unknown on the reader) | Rename the package/service/method |

### Call types → Orderly use
| Type | Orderly use |
| --- | --- |
| Unary | `Catalog.GetPrices(ids)`: batch fixes the W1 N+1 |
| Server streaming | `Inventory.WatchStock(skus)`: live availability feed |
| Client streaming | `Inventory.BulkAdjust(stream)`: warehouse import |
| Bidi streaming | `Ordering ↔ Inventory` reservation conversation (exploration only) |

### Deadlines vs cancellation
```mermaid
sequenceDiagram
    participant GW as Gateway
    participant O as Ordering
    participant C as Catalog
    GW->>O: POST /orders (client budget 2s)
    O->>C: GetPrices (deadline = now + remaining budget − margin)
    Note over O,C: grpc-timeout header carries remaining time
    C-->>O: DEADLINE_EXCEEDED at 1.8s
    O-->>GW: 504 / problem+json, no order written
```
- `deadline` is **absolute** and travels with the call (`grpc-timeout`); `CancellationToken` is local.
- `EnableCallContextPropagation()` on the client factory forwards the inbound deadline + cancellation.
- Retries/hedging via service config: only for **idempotent** methods; respect retry throttling.

### Service-to-service auth
| Option | Pros | Cons |
| --- | --- | --- |
| JWT (client credentials, e.g. Keycloak/Duende) | Identity + claims/scopes, works through proxies | Token issuer dependency, expiry handling |
| mTLS | Strong channel identity, no token service | Cert lifecycle/rotation, identity = cert only; mesh usually does it (W8) |

## 🛠️ Labs
- **L1 · Contracts (2 h):** `Orderly.Contracts` project with `catalog.proto`, `inventory.proto`; `GetPrices` unary
  + `WatchStock` server-streaming. Replace Ordering's per-line REST with one gRPC call. Measure W1 vs W2 latency.
- **L2 · Deadlines, errors, auth (3 h):** propagate deadlines gateway→ordering→catalog; map `RpcException` status
  to problem+json; interceptor for logging; JWT auth with a local Keycloak container (or mTLS with dev certs).
- **L3 · Break it (1.5 h):** Catalog chaos delay > deadline: verify no order is written and Catalog stops work on
  cancellation. Add a field to a message and deploy only one side; then **break** compatibility on purpose and observe.

## 🎤 Interview
- "Why does gRPC load-balance badly behind a Kubernetes Service, and what are three fixes?"
- "How do you evolve a protobuf contract used by 6 teams?"
- "Deadline vs timeout vs cancellation: what travels across the network?"
- "When would you *not* use gRPC between services?"

## ✅ Completion criteria
- [ ] Ordering prices an order with **one** gRPC call; latency compared with W1 in your notes
- [ ] Deadline propagation demonstrated across 2 hops (trace or logs)
- [ ] Service-to-service auth enforced; unauthenticated call rejected with `UNAUTHENTICATED`
- [ ] Compatibility experiment written up (safe change + breaking change)
- [ ] Decision matrix REST/gRPC/messaging for every Orderly interaction added to ADR-0001
- [ ] Checkpoint ≥ 80%

## 📚 Read
- learn.microsoft.com: *gRPC on .NET*: deadlines & cancellation, client factory, interceptors, performance best practices
- protobuf.dev: *Language Guide (proto3)* → "Updating a message type"; grpc.io: *Load balancing* blog post
