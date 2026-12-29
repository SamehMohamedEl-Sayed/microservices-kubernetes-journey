# Week 4 · Sagas and distributed transactions ★ priority

**Dates:** Jan 4–10 · **Phase:** 3 Distributed transactions & reliability · **Builds on:** W1 idempotency, W3 outbox/inbox
**Extra time budget:** this week may take 12–14 h, borrowed from Week 6 if your Docker baseline is strong.

## 🎯 Outcomes
1. Explain precisely why ACID ends at the service boundary and why 2PC isn't the answer in microservices.
2. Design a saga: classify steps as compensatable / pivot / retriable, and place the pivot deliberately.
3. Implement an **orchestrated** place-order saga with persisted state, timeouts, compensation and reconciliation.
4. Implement the same flow **choreographed** and argue when each wins.
5. Prove recovery under: decline, timeout, duplicate/out-of-order events, orchestrator crash mid-flight.

## 🧠 Go deep

### Why not one transaction?
- Each service owns its database → there is no shared transaction manager.
- **2PC/XA**: prepare (vote) → commit. If the coordinator dies after prepare, participants hold locks **indefinitely**
  (blocking protocol). RabbitMQ, most NoSQL stores and HTTP APIs don't participate. Throughput is bounded by the
  slowest participant. 3PC adds a phase but still fails under partitions.
- So: give up **isolation** (the "I" of ACID), keep atomicity via **compensation**, and design for it.

### Saga anatomy (Garcia-Molina 1987, applied)
| Step | Service | Type | Compensation |
| --- | --- | --- | --- |
| 1 Create order (Pending) | Ordering | compensatable | Cancel order |
| 2 Reserve stock | Inventory | compensatable | Release reservation |
| 3 Authorize payment | Payment | **pivot** (point of no return) | (none after this succeeds) |
| 4 Confirm order | Ordering | retriable | must eventually succeed |
| 5 Notify customer | Notification | retriable | – |

Lack of isolation creates anomalies: **lost updates, dirty reads** (others see `Pending` orders, reserved stock),
**fuzzy reads**. Countermeasures: *semantic lock* (status `Pending` blocks other changes), *commutative updates*,
*pessimistic view* (reorder steps so risky ones come later), *reread value*, *version file*.

### Orchestration
```mermaid
stateDiagram-v2
    [*] --> Pending: OrderPlaced
    Pending --> StockReserved: StockReserved
    Pending --> Cancelled: StockRejected
    Pending --> Cancelled: Timeout(30s) / release
    StockReserved --> PaymentAuthorized: PaymentAuthorized
    StockReserved --> Compensating: PaymentDeclined / Timeout
    Compensating --> Cancelled: StockReleased
    PaymentAuthorized --> Confirmed: OrderConfirmed
    Confirmed --> [*]
    Cancelled --> [*]
```
```mermaid
sequenceDiagram
    autonumber
    participant O as Ordering (orchestrator)
    participant I as Inventory
    participant P as Payment
    O->>O: tx: Order(Pending) + SagaState + outbox(ReserveStock)
    O->>I: ReserveStock (command)
    I->>I: tx: reservation + inbox + outbox(StockReserved)
    I-->>O: StockReserved
    O->>O: tx: SagaState=StockReserved + outbox(AuthorizePayment) + schedule timeout
    O->>P: AuthorizePayment
    P-->>O: PaymentDeclined
    O->>O: tx: SagaState=Compensating + outbox(ReleaseStock)
    O->>I: ReleaseStock
    I-->>O: StockReleased
    O->>O: tx: Order=Cancelled, SagaState=Done
```

**Saga state management:** a row per saga (`saga_id`, `state`, `version`, `data jsonb`, `deadline_at`), updated
with **optimistic concurrency** (`xmin` / version column). Every transition = one local tx: state change + outbox
message(s). Handlers are idempotent via the Inbox. Timeouts are **data** (`deadline_at`) scanned by a
leader-elected job (Week 11), or delayed messages: never in-memory timers.

### Choreography vs orchestration
| | Choreography (events) | Orchestration (commands) |
| --- | --- | --- |
| Coupling | Services know events, not each other | Orchestrator knows all participants |
| Visibility | Flow is implicit, spread over N services | Flow is explicit in one state machine |
| Changes | Adding a step touches several services | One place |
| Failure handling | Each service reacts to failure events | Central, testable compensation logic |
| Risk | Cyclic dependencies, "pinball" | Orchestrator becomes a god service |
| Good for | 2–3 steps, stable flows | ≥ 4 steps, business-critical, needs timeouts & audits |

### Failure modes you must handle
- **Duplicate event** (redelivery) → Inbox dedup + idempotent transition (state already past it → ignore).
- **Out-of-order** (`PaymentAuthorized` before `StockReserved` processed) → state machine rejects/defers invalid transitions.
- **Timeout vs late success** → payment authorizes after you compensated → compensation for the compensation
  (void authorization) or reconciliation.
- **Compensation fails** → retry forever with backoff (compensations must be retriable) → alert → manual repair queue.
- **Orchestrator crash** → state is in Postgres; on restart, pending sagas resume from outbox and timeouts.
- **Reconciliation**: periodic job comparing Ordering/Inventory/Payment facts (e.g. reservations older than 1 h
  without a confirmed order) → repair commands. This is how real payment systems sleep at night.

### Library vs hand-rolled
This week: **hand-roll** the state machine (≈300 lines) so the mechanics are yours. Then compare with
MassTransit sagas / Wolverine / Temporal / Dapr Workflow and write ADR-0003 (durable execution vs saga framework vs own).

## 🛠️ Labs
- **L1 · Orchestrated saga (5 h):** Inventory + Payment services (minimal), saga table, transitions via outbox/inbox,
  timeouts with `deadline_at` scanner, compensation.
- **L2 · Choreographed variant (2 h):** same happy path with events only, on a branch; compare code + traces.
- **L3 · Break it (3 h):** a scripted matrix: payment decline · inventory timeout · duplicate `StockReserved` ·
  reversed event order · kill Ordering between steps 2 and 3 · payment succeeds after timeout. Each must end in a
  consistent state; a reconciliation report must show 0 orphans.

## 🎤 Interview
- "Design checkout across Inventory and Payment without distributed transactions. Where's your pivot and why?"
- "What anomalies does a saga allow that a DB transaction wouldn't, and how do you mitigate them?"
- "Your compensation call fails permanently. Now what?"
- "Choreography or orchestration for a 7-step loan approval? Defend it."
- "Temporal vs a hand-rolled saga: when is the dependency worth it?"

## ✅ Completion criteria
- [ ] Orchestrated saga passes all 6 failure scenarios (scripted, repeatable)
- [ ] Reconciliation job reports 0 inconsistencies after the chaos run
- [ ] Choreographed variant runs the happy path; comparison written
- [ ] ADR-0002 saga design · ADR-0003 framework choice
- [ ] Checkpoint ≥ 80% · milestone review

## 📚 Read
- Garcia-Molina & Salem, *Sagas* (1987), short and still the reference
- Chris Richardson, *Microservices Patterns* ch. 4 (sagas, countermeasures)
- Caitie McCaffrey, *Distributed Sagas: A Protocol for Coordinating Microservices* (talk)
- Temporal docs: *What is durable execution*, for the ADR comparison
