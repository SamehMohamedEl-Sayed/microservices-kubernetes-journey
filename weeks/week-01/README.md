# Week 1 · Architecture refresher → advanced distributed design

**Dates:** Mon Dec 14 – Sun Dec 20, 2026 · **Phase:** 1 Advanced microservices architecture · **Time:** ~10 h
**Builds on:** your production experience · **Feeds:** every later week (Orderly's boundaries are fixed here)

## 🎯 Outcomes

By Sunday you can:
1. Name the **four kinds of coupling** in a service landscape and point to each one in Orderly.
2. Explain why CAP is the wrong first question, and state Orderly's actual consistency guarantees per interaction (PACELC).
3. Implement an **idempotent** `POST /orders` that is correct under concurrent duplicates **and** crashes.
4. Defend Orderly's service boundaries in a one-page **ADR-0001**.

## ⚡ Refresh (30 min, skim, you know this)

| Principle | The part people get wrong in production |
| --- | --- |
| Bounded context | Boundaries follow *language and invariants*, not entities. "Product" in Catalog ≠ "Product" in Ordering (a snapshot of price at order time). |
| Database per service | It's about **ownership of writes and schema**, not physical servers. Orderly runs one Postgres with per-service databases + logins (ADR-0000). Sharing a *table* is the coupling, not sharing a *server*. |
| API gateway | Edge concerns only (routing, auth termination, rate limiting, aggregation). Business logic in the gateway is a distributed monolith's favourite hiding place. |
| Sync vs async | Sync = temporal coupling (both must be up, latency adds). Async = availability, but you trade it for eventual consistency and operational complexity. |

## 🧠 Go deep

### 1. Coupling: four kinds, one system

| Coupling | Definition | Orderly example (today) | Mitigation you'll build |
| --- | --- | --- | --- |
| **Temporal** | Both parties must be available at the same time | Ordering calls Catalog per line during `POST /orders` | Week 2 batching + deadlines, Week 3 async, Week 5 fallback |
| **Data / schema** | One service depends on another's data shape | Ordering deserialises Catalog's product JSON | Explicit contracts (Week 2 proto), tolerant reader |
| **Deployment** | Must release together | None yet (keep it that way!) | Backward-compatible contracts, expand/contract |
| **Semantic / domain** | Shared business meaning leaks across | "Price" meaning (list price vs charged price) | Copy price into OrderLine: Ordering owns *charged* price |

**Connascence lens:** prefer weaker forms (name, type) across service boundaries; strong forms (timing, value,
execution order) must stay *inside* a service. Every sync call is connascence of timing.

### 2. CAP is a partition-time question; PACELC is the everyday one

```mermaid
flowchart TD
    Q{Network partition?} -->|Yes: P| A[Choose Availability<br/>or Consistency]
    Q -->|No: Else| L[Choose Latency<br/>or Consistency]
    A --> A1[Orderly Catalog read:<br/>serve stale cache = PA]
    A --> A2[Payment capture:<br/>refuse = PC]
    L --> L1[Ordering reads own DB:<br/>strong, low latency]
    L --> L2[Order status via events:<br/>EL, eventual]
```

Mechanics to be able to explain:
- A single Postgres primary is **CP** for its own data; the moment Ordering *copies* a price it becomes eventually
  consistent with Catalog: by design.
- RabbitMQ quorum queues use **Raft**: a minority partition stops accepting writes (CP for the queue).
- Redis (single node, async replication) is neither; failover can **lose acknowledged writes**. Never put a
  correctness invariant in Redis alone (Week 5 locks).
- Consistency guarantees to name precisely: *linearizable*, *serializable*, *read-your-writes*, *monotonic reads*,
  *causal*, *eventual*. "Consistent" alone is not an answer in an interview.

### 3. Distributed transactions, why they hurt, and what you'll do instead

Placing an order touches Ordering, Inventory and Payment. Options, previewed (Week 4 goes deep):

| Option | Why it fails / costs |
| --- | --- |
| One shared DB transaction | Destroys ownership; schema coupling; one DB = one failure + scaling domain |
| 2PC / XA | Coordinator is a blocking SPOF; locks held across network; RabbitMQ & most cloud DBs don't participate |
| **Saga** (local tx + messages + compensation) | Eventual consistency, compensations must be designed, needs idempotency everywhere |

Takeaway: **idempotency is the foundation the rest of the program stands on.** Retries (Week 5), at-least-once
delivery (Week 3) and saga recovery (Week 4) are all only safe if handlers are idempotent.

### 4. Idempotency: mechanics, not slogans

An operation is idempotent if applying it N times has the same *effect* as once. HTTP `POST` is not, so you make it so:

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant O as Ordering
    participant DB as ordering db
    C->>O: POST /orders (Idempotency-Key: K)
    O->>DB: INSERT idempotency(K, hash, status=in_progress)  ◄ claim first
    alt key already exists
        DB-->>O: unique violation
        O->>DB: SELECT record K
        O-->>C: stored response / 409 if still in progress / 422 if hash differs
    else claimed
        O->>O: price lines, build order
        O->>DB: BEGIN; INSERT order; UPDATE idempotency(K, 201, body); COMMIT  ◄ atomic
        O-->>C: 201 + body
    end
    Note over C,O: Timeout? Client retries with the SAME key → gets the stored 201
```

Design questions you must answer (in ADR-0001):
- **Where** is the key stored? Same DB + same transaction as the effect, or you can't make it atomic.
- **Scope**: per client/tenant (`customerId + key`), or keys can collide across customers.
- **Fingerprint**: hash the request; same key + different body = client bug → 422.
- **In-flight duplicates**: a second request while the first is still running → `409 Conflict` + `Retry-After`.
- **Retention**: how long do keys live? (Stripe: 24 h.) Cleanup job = Week 11 distributed scheduling.
- **What counts as the response**: replay the exact status + body, including failures? (Usually: don't store 5xx.)

### 5. Designing resilient boundaries (checklist)

- Can this service fulfil its **core** use case if each dependency is down? If not, is that a deliberate choice?
- Does it **own** every piece of data it needs to make its decisions (or a copy it's allowed to be stale on)?
- Is every inbound operation **idempotent**, and every outbound call bounded by a **deadline**?
- Are its events facts in the **past tense** ("OrderPlaced"), owned and published by it alone?
- Could another team deploy it without coordinating with you?

## 🛠️ Labs

> Start the environment first: `scripts\infra-up.ps1`, then run the three services (see [platform/README.md](../../platform/README.md)).

### L1 · Map the coupling (1.5 h)
1. Run Orderly, create an order through the gateway (`scripts\lab-w1-place-order.ps1`).
2. Draw the current sequence diagram for `POST /ordering/orders` (Mermaid in `docs/architecture/orderly-place-order.md`).
3. Mark every coupling from the table above on it. Count the network hops for a 3-line order. (Hint: it's N+1.)
4. Write the "if Catalog is down" and "if Catalog is slow" behaviour you *expect*, then prove it in L3.

### L2 · Fix idempotency (3 h) ★ core
1. `scripts\lab-w1-duplicate-submit.ps1 -Parallel 20`: fires 20 concurrent requests with the **same** key.
2. Observe: how many orders were created? How many 500s? Check with `GET /ordering/orders?customerId=...`.
3. Identify **both** bugs in `platform/src/Orderly.Ordering.Api/Program.cs` (one is concurrency, one is partial failure).
   Prove the second one: add a temporary `throw` between the two `SaveChangesAsync` calls, retry with the same key.
4. Fix using Postgres only: claim-first insert, single transaction for order + record, `409` for in-flight,
   `422` for body mismatch, scope the key by customer.
5. Re-run the script: exactly **one** order, every response identical (201 or replayed 201) or 409.

### L3 · Break it: temporal coupling (1.5 h)
1. `Invoke-RestMethod -Method Post "http://localhost:8081/chaos?delayMs=3000"` → Catalog is slow. Place an order. Time it.
2. `...chaos?errorRate=0.5` → half of Catalog calls fail. What does the client see? What's in Ordering's DB?
3. Stop Catalog entirely. What does `/health/ready` on Ordering report, and **should** it report unhealthy?
   (Preview of Week 7: readiness that depends on a downstream causes cascading removal from load balancing.)
4. Write down 3 options to decouple (cache prices, replicate catalog via events, accept order then price async)
   and the consistency each gives up. This feeds ADR-0001.

## 🧪 Failure scenarios to reason about (interview-grade)

1. Client times out at 10 s, but the order **was** created at 9.9 s. Client retries without a key. What happens? With a key?
2. Two Ordering replicas receive the same key 2 ms apart. Where exactly is the race decided?
3. Catalog changes a price while an order is being placed. Which price is correct, and who decides?
4. The idempotency table grows to 200 M rows. What breaks first, and how do you expire safely?

## 🎤 Interview questions

- "Your team says *database per service* is too expensive. What do you actually need to keep, and what can you compromise on?"
- "Explain PACELC using a system you built. Where did you choose latency over consistency and what did it cost?"
- "How do you make a payment API idempotent? Walk me through the table schema and transaction boundaries."
- "Give me an example of temporal coupling that looked harmless and caused an outage."
- "When would you deliberately merge two microservices?"

## ✅ Completion criteria

- [ ] L1 sequence diagram with couplings marked, committed under `docs/architecture/`
- [ ] L2: duplicate-submit script yields exactly 1 order and 0 × 500 across 3 runs; crash-between-writes case handled
- [ ] L3: written observations for slow / failing / down Catalog
- [ ] **ADR-0001** `docs/architecture/adr/0001-orderly-boundaries.md`: services, data ownership, consistency per interaction, idempotency design
- [ ] Checkpoint quiz ≥ 80% in the guide
- [ ] Milestone review with the mentor: defend ADR-0001 for 15 min

## 📚 Read (pick, don't do all)

- Martin Kleppmann, *Designing Data-Intensive Applications*, ch. 5 (replication) & 9 (consistency): the precise vocabulary
- Daniel Abadi, *Consistency Tradeoffs in Modern Distributed Database System Design* (PACELC paper, 6 pages)
- Brandur Leach, *Implementing Stripe-like Idempotency Keys in Postgres*: the best practical write-up
- Vlad Khononov, *Balancing Coupling in Software Design* (2024), ch. on integration strength vs distance

Sessions this week: [sessions/](sessions/)
