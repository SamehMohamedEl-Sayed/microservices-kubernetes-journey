# Week 5 · Resilience and complex failure handling

**Dates:** Jan 11–17 · **Phase:** 3 Distributed transactions & reliability · **Builds on:** W2 deadlines, W3 retries, W4 saga
**Libraries:** `Microsoft.Extensions.Resilience` / `Microsoft.Extensions.Http.Resilience` (built on **Polly v8**),
`System.Threading.RateLimiting`, ASP.NET Core rate limiting middleware, Toxiproxy for network faults.

## 🎯 Outcomes
For each pattern below you can state: **1** the problem · **2** internals · **3** when · **4** when NOT ·
**5** a real production failure · **6** the .NET implementation · **7** how to verify it.
And you can compose them in the right order and prove the composition with fault injection.

## 🧠 Pattern sheet

| Pattern | Problem | Internals | Use when | Don't when | Production failure | Verify by |
| --- | --- | --- | --- | --- | --- | --- |
| **Timeout** | Hanging calls hold threads/connections | Linked CTS; pessimistic vs optimistic | Every remote call | Never skip it | No timeout on DB call → pool exhausted → whole API down | Toxiproxy `latency` > timeout |
| **Retry + backoff + jitter** | Transient faults | Attempt loop; delay = base·2ⁿ · decorrelated jitter; predicate on exception/status | Idempotent ops, transient errors (503, timeouts) | Non-idempotent writes; 4xx; when caller also retries (multiplication) | 3 layers × 3 retries = 27× load during an incident (retry storm) | Count calls downstream under 50% errors |
| **Circuit breaker** | Hammering a failing dependency; slow failure | Closed → Open (failure ratio over sampling window, min throughput) → Half-open probe | Dependency outages lasting seconds+ | Per-request validation errors; very low traffic (never trips) | Breaker shared across tenants trips for everyone | Force 100% errors → fast `BrokenCircuitException`, recovery after break duration |
| **Bulkhead / concurrency limiter** | One slow dependency eats all capacity | Semaphore + queue (`ConcurrencyLimiter`) | Mixed-criticality dependencies | Single dependency services | Slow reporting endpoint starved checkout threads | Saturate one dependency, measure others' latency |
| **Rate limiting** | Overload, abuse, fairness | Token bucket / fixed / sliding window / concurrency; partitioned by key | Edges (gateway), per tenant/client | As a substitute for capacity planning | No per-tenant limit: one tenant's batch job took down the API | k6 burst → 429s with `Retry-After` |
| **Hedging** | Tail latency | Send a 2nd request after p95 delay, take first | Idempotent reads with high variance | Writes; when it doubles load on a saturated dep | Hedging during overload doubled load | p99 before/after |
| **Fallback / degradation** | User impact of a failed dependency | Alternative result: cache, default, queue for later | Non-critical features (recommendations, prices from cache) | When stale/default data is wrong (payments) | Fallback silently served 0 prices | Kill dep → feature degrades, core works |

**Composition order (outer → inner):** rate limiter → total timeout → retry → circuit breaker → attempt timeout → call.
That's what `AddStandardResilienceHandler()` gives you; know each layer before you trust its defaults.

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: failure ratio ≥ 50% over 30s window (min 20 calls)
    Open --> HalfOpen: after break duration (e.g. 15s)
    HalfOpen --> Closed: probe succeeds
    HalfOpen --> Open: probe fails
```

## 🧠 Beyond HTTP calls
- **Cascading failure:** latency (not errors) is the killer: queues grow, threads block, health checks fail, pods restart,
  remaining pods get more load. Load shedding + deadlines + bounded queues break the loop.
- **Partial outage / partitions:** a replica that can reach the DB but not RabbitMQ. Design: outbox keeps accepting; relay backs off.
- **Broker failure:** publisher confirms timing out → outbox absorbs; consumers reconnect with backoff (RabbitMQ.Client auto-recovery).
- **Database failure:** connection pool exhaustion, failover (Npgsql `Multiplexing`, `Target Session Attributes`), retrying EF Core execution strategy vs your own transaction boundaries.
- **Poison messages:** W3 parking lot + alert + replay tooling.
- **Distributed locks:** Redis `SET NX PX` is a *lease*, not a lock: GC pause / clock drift → two holders. Kleppmann's
  critique of Redlock; **fencing tokens** (monotonic number checked by the resource) or use Postgres advisory locks /
  `SELECT … FOR UPDATE` when the resource is the database anyway.
- **Races:** lost update (use optimistic concurrency: `xmin`/rowversion), write skew (serializable or explicit lock),
  check-then-act across services (impossible to fix with locks; redesign with reservations, as in W4).

## 🛠️ Labs
- **L1 · Pipelines (3 h):** resilience pipelines per dependency (Catalog gRPC, Payment, RabbitMQ publish, Postgres);
  telemetry from Polly (`Polly` meter) visible in metrics.
- **L2 · Chaos suite (3 h):** Toxiproxy in front of Postgres and RabbitMQ (`infra-up.ps1 -Chaos`), xUnit tests that
  inject latency/reset/timeout toxics and assert behaviour: breaker opens, retries bounded, saga still consistent.
- **L3 · Break it: overload (2 h):** k6 at 3× capacity; demonstrate a retry storm, then fix with retry budgets,
  rate limiting at the gateway (per-customer partition), and load shedding. Plus a fencing-token demo for the stock lock.

## 🎤 Interview
- "Retry or circuit breaker? Explain how they interact, and the order you'd compose them in."
- "Walk me through a cascading failure you've seen and the 3 changes that would have contained it."
- "Is Redlock safe? When is a Redis lock good enough?"
- "How do you test resilience policies so they don't rot?"

## ✅ Completion criteria
- [ ] Per-dependency resilience ADR (ADR-0004) with chosen timeouts/thresholds and *why*
- [ ] Chaos test suite green in CI-able form (`dotnet test --filter Category=Chaos`)
- [ ] Retry storm reproduced and then contained (before/after numbers)
- [ ] Mid-program gate: saga + resilience demo under injected faults
- [ ] Checkpoint ≥ 80%

## 📚 Read
- learn.microsoft.com: *Build resilient HTTP apps* (Microsoft.Extensions.Http.Resilience), pollydocs.org strategies
- Google SRE book ch. 21–22 (handling overload, cascading failures)
- Marc Brooker (AWS): *Timeouts, retries and backoff with jitter*; Kleppmann: *How to do distributed locking*
