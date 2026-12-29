# Week 3 · Messaging and event-driven architecture

**Dates:** Dec 28 – Jan 3 · **Phase:** 2 Inter-service communication · **Builds on:** W1 idempotency, W2 contracts

## 🎯 Outcomes
1. Explain RabbitMQ's model and guarantees at the level of frames: confirms, acks, redelivery, quorum queues.
2. Build loss-free publishing with the **Outbox** and duplicate-safe consuming with the **Inbox**.
3. Design retry + dead-letter topologies that don't block or storm.
4. Version event contracts without lock-step deployments; argue RabbitMQ vs Kafka for a given workload.

## 🧠 Go deep

### The dual-write problem → Outbox
```mermaid
sequenceDiagram
    participant O as Ordering
    participant DB as ordering db
    participant R as Relay (BackgroundService)
    participant MQ as RabbitMQ
    O->>DB: BEGIN; INSERT order; INSERT outbox(OrderPlaced); COMMIT
    loop every 500ms / LISTEN-NOTIFY
        R->>DB: SELECT ... FOR UPDATE SKIP LOCKED LIMIT 100
        R->>MQ: publish (persistent, confirm mode)
        MQ-->>R: basic.ack (confirm)
        R->>DB: UPDATE outbox SET sent_at = now()
    end
    Note over R,MQ: crash after publish, before UPDATE → message sent twice → consumers MUST be idempotent (Inbox)
```

### Guarantees, precisely
| Mechanism | Guarantees | Does NOT guarantee |
| --- | --- | --- |
| Publisher confirm | Broker took responsibility (persisted to quorum majority) | That it was routable (use `mandatory` + returns) or consumed |
| Consumer manual ack | Message removed only after you ack | No duplicates: crash after work, before ack → redelivery |
| Quorum queue | Raft-replicated, poison-message `delivery-limit` | Ordering under competing consumers |
| Prefetch (QoS) | Bounds in-flight unacked per consumer | Fairness if handlers vary wildly in time |

**Delivery semantics:** at-most-once (ack before work), at-least-once (ack after work), **effectively-once**
= at-least-once + idempotent handler (Inbox table keyed by message-id, written in the same tx as the effect).

### Retry topology (no blocking, no storms)
`orders.events` → queue `inventory.order-placed` → on failure: nack → DLX → `...retry.5s` (TTL) → back to
main → after N attempts (`x-delivery-count` on quorum queues) → `...parking-lot` for humans. Never `requeue=true`
in a tight loop (that's a hot poison loop).

### Contracts
- Event = fact, past tense, owned by its publisher. Command = request to one owner. Document = state transfer.
- Envelope: `messageId`, `type`, `version`, `occurredAt`, `correlationId`, `causationId`, `traceparent`.
- Evolution: additive only; new major version = new type, published in parallel until consumers move.
- **Library choice:** raw `RabbitMQ.Client` 7.x (async API) this week so you see the mechanics. MassTransit v9 is
  commercially licensed; Wolverine / Rebus / NServiceBus are alternatives: ADR it in Week 4.

### RabbitMQ vs Kafka (short)
Smart broker/dumb consumer, per-message routing & acks, queues deleted on consume → **RabbitMQ**.
Dumb log/smart consumer, replay, partitions for ordering + scale, retention → **Kafka**. RabbitMQ Streams sits between.

## 🛠️ Labs
- **L1 · Topology & confirms (2 h):** declare exchange/queues/bindings in code; publisher with confirms + `mandatory`;
  competing consumers with prefetch 1 vs 50: measure throughput and fairness in the management UI (15673).
- **L2 · Outbox + Inbox (3.5 h):** Ordering writes `OrderPlaced` to outbox in the same tx; relay with
  `SKIP LOCKED` (safe with 3 replicas); Notification consumer with Inbox table.
- **L3 · Break it (1.5 h):** `docker restart orderly-rabbitmq` mid-load: 0 lost, duplicates absorbed; poison message
  → parking lot after 5 attempts; kill the relay between publish and UPDATE.

## 🎤 Interview
- "Why is 'exactly-once delivery' impossible, and what do you build instead?"
- "Outbox: polling vs CDC log-tailing. Trade-offs?"
- "A consumer is 30 minutes behind. Walk me through diagnosing it."
- "How do you change an event schema consumed by five services?"

## ✅ Completion criteria
- [ ] 10 000 orders under broker restart → exactly 10 000 handled effects (script output)
- [ ] Poison message parked after N deliveries; main queue keeps flowing
- [ ] Event envelope + versioning rules documented in `docs/communication/event-contracts.md`
- [ ] Checkpoint ≥ 80%

## 📚 Read
- rabbitmq.com: *Reliability Guide*, *Consumer Acknowledgements and Publisher Confirms*, *Quorum Queues*
- Chris Richardson, microservices.io: *Transactional outbox*, *Idempotent consumer*
