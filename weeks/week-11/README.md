# Week 11 · Advanced distributed systems

**Dates:** Feb 22–28 · **Phase:** 6 Advanced & capstone · **Builds on:** everything; Postgres already runs with `wal_level=logical`

## 🎯 Outcomes
1. Decide when CQRS and event sourcing pay for themselves, and when CRUD wins.
2. Feed a read model from **CDC** (Debezium → RabbitMQ) and from domain events; compare.
3. Cache correctly: invalidation, stampede protection, `HybridCache`, consistency expectations.
4. Run singleton work safely in a replicated service (leader election with K8s Leases).
5. Reason about HA/DR with RPO/RTO numbers, and about multi-tenancy isolation models.

## 🧠 Go deep (pick depth based on your baseline; the mentor will adjust)
| Topic | Mechanics to master | Use when | Avoid when |
| --- | --- | --- | --- |
| **CQRS** | Separate write model (invariants) and read models (queries), updated async | Read/write shapes or scale differ a lot; many views | Simple CRUD; strong read-after-write required everywhere |
| **Event sourcing** | Append-only streams, optimistic concurrency on stream version, projections, snapshots, upcasting | Audit is the product (ledgers, workflows), temporal queries | Most entities; teams new to it; GDPR erasure is hard |
| **CDC** | Logical replication slot → Debezium reads WAL → events; outbox via CDC (Debezium outbox router) | Integrating legacy DBs; outbox without polling | Domain events with intent (CDC gives *row changes*, not *meaning*) |
| **Caching** | Cache-aside, write-through, TTL + jitter, versioned keys, invalidation via events, request coalescing (`HybridCache`) | Read-heavy, tolerant of staleness | Data that must be linearizable (stock counts at checkout) |
| **Consistency models** | Linearizable · sequential · causal · read-your-writes · monotonic · eventual | Name the one each Orderly read needs | "Consistent" without a qualifier |
| **Multi-tenancy** | Silo (DB/tenant), pool (tenant_id + RLS), bridge; noisy neighbour controls (quotas, rate limits per tenant) | SaaS | Single-tenant gov platforms (but still need per-agency isolation) |
| **Distributed scheduling** | At-least-once jobs, idempotent, leases; Quartz clustered vs K8s CronJob vs Hangfire | Cleanups, reconciliation, timeouts scan | Per-request work |
| **Leader election** | K8s `coordination.k8s.io/Lease` (holder, renew time, lease duration); fencing again | One active instance of a job in N replicas | When idempotent parallel work is possible (prefer it) |
| **HA / DR** | Replicas across zones, PDBs, Postgres streaming replication & failover (CloudNativePG), backups + restore *tested*, RPO/RTO | Always, with explicit numbers | Assuming backups work without a restore drill |
| **Performance** | k6 load profiles, Little's law, connection pools, EF Core query plans, thread-pool starvation | Before scaling out | Guessing |

## 🛠️ Labs
- **L1 · CQRS read model via CDC (3.5 h):** Debezium Server (or Kafka Connect-less setup) on the ordering DB →
  RabbitMQ → `OrderHistory` read model in Redis/Postgres; compare with the event-fed version.
- **L2 · Caching + leader election (2.5 h):** HybridCache for catalog prices with event-driven invalidation and
  stampede test; idempotency-key cleanup + saga timeout scanner as a Lease-elected singleton in 3 replicas.
- **L3 · Break it + measure (2 h):** kill the leader (time to takeover), delete the replication slot (what happens
  to WAL disk?), restore Postgres from backup into a new namespace (measure RTO), k6 report with the bottleneck found.

## 🎤 Interview
- "When is event sourcing the wrong choice?"
- "CDC-based outbox vs polling outbox: trade-offs?"
- "How do you invalidate a cache across 12 replicas without a stampede?"
- "Design DR for Orderly with RPO 5 min and RTO 30 min."

## ✅ Completion criteria
- [ ] Read model fed by CDC, with lag measured
- [ ] Leader-elected jobs survive leader kill; takeover time documented
- [ ] Restore drill with measured RTO · k6 report · Checkpoint ≥ 80%

## 📚 Read
- Kleppmann *DDIA* ch. 11 (stream processing) & 12; debezium.io *Outbox Event Router*; learn.microsoft.com *HybridCache*; kubernetes.io *Leases*
