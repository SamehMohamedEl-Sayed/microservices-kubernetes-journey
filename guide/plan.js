/* Program plan for the interactive guide. Source of truth: ROADMAP.md.
   When the roadmap changes, update this file and bump PLAN.version. */
window.PLAN = {
  version: "2026-12-11",
  start: "2026-12-14",
  weeksTotal: 12,
  phases: {
    1: { name: "Advanced architecture",      color: "var(--p1)" },
    2: { name: "Inter-service communication", color: "var(--p2)" },
    3: { name: "Distributed reliability",     color: "var(--p3)" },
    4: { name: "Containers & Kubernetes",     color: "var(--p4)" },
    5: { name: "Production engineering",      color: "var(--p5)" },
    6: { name: "Advanced & capstone",         color: "var(--p6)" }
  },
  weeks: [
    { n: 1, phase: 1, dates: "Dec 14–20", title: "Architecture refresher → advanced design",
      milestone: "ADR-0001: Orderly boundaries, data ownership, consistency, idempotency",
      topics: ["Four kinds of coupling", "CAP vs PACELC in practice", "Consistency vocabulary", "Distributed transactions preview", "Idempotency keys: claim-first, atomic, scoped", "Resilient boundary checklist"],
      labs: ["L1 Map the coupling", "L2 Fix idempotency ★", "L3 Break it: temporal coupling"] },
    { n: 2, phase: 2, dates: "Dec 21–27", title: "gRPC & communication patterns",
      milestone: "Ordering → Catalog/Inventory over gRPC with deadlines, auth, streaming",
      topics: ["HTTP/2 framing & gRPC on the wire", "Protobuf compatibility rules", "4 call types", "Deadlines vs cancellation propagation", "Service-to-service auth (JWT vs mTLS)", "gRPC load balancing", "REST vs gRPC vs messaging"],
      labs: ["L1 Contracts & batch pricing", "L2 Deadlines, errors, auth", "L3 Break it: deadlines & compatibility"] },
    { n: 3, phase: 2, dates: "Dec 28–Jan 3", title: "Messaging & event-driven architecture",
      milestone: "Outbox → RabbitMQ → Inbox with zero loss under broker restart",
      topics: ["AMQP model & routing", "Quorum queues & prefetch", "Publisher confirms & mandatory", "Acks & delivery semantics", "Retry topology, DLX, parking lot", "Outbox & Inbox", "Event contracts & versioning", "RabbitMQ vs Kafka"],
      labs: ["L1 Topology & confirms", "L2 Outbox + Inbox", "L3 Break it: broker restart & poison"] },
    { n: 4, phase: 3, dates: "Jan 4–10", title: "Sagas & distributed transactions ★",
      milestone: "Place-order saga survives 6 failure scenarios; reconciliation shows 0 orphans",
      topics: ["Why ACID stops at the boundary", "2PC and its blocking failure", "Compensatable / pivot / retriable steps", "Isolation anomalies & countermeasures", "Orchestration state machine", "Choreography trade-offs", "Timeouts as data", "Duplicates & out-of-order events", "Reconciliation", "Framework vs durable execution"],
      labs: ["L1 Orchestrated saga", "L2 Choreographed variant", "L3 Break it: 6-scenario matrix"] },
    { n: 5, phase: 3, dates: "Jan 11–17", title: "Resilience & complex failure handling",
      milestone: "Chaos suite green; retry storm reproduced and contained",
      topics: ["Timeouts", "Retry + backoff + jitter, budgets", "Circuit breaker internals", "Bulkhead / concurrency limiter", "Rate limiting algorithms", "Hedging & fallback", "Cascading failures", "Broker / DB / partition failures", "Distributed locks & fencing", "Races: lost update, write skew"],
      labs: ["L1 Resilience pipelines", "L2 Chaos suite (Toxiproxy)", "L3 Break it: overload & retry storm"] },
    { n: 6, phase: 4, dates: "Jan 18–24", title: "Advanced Docker",
      milestone: "Hardened images < 120 MB, 0 criticals; full system with one command",
      topics: ["containerd/runc, namespaces, cgroups v2", "Layers, BuildKit cache", "Chiseled vs Alpine vs AOT", "Networking & DNS", "Volumes vs bind mounts", "Container security", ".NET GC in containers", "Troubleshooting without a shell"],
      labs: ["L1 Image hardening", "L2 Whole-system Compose + migrator", "L3 Break it: OOMKill"] },
    { n: 7, phase: 4, dates: "Jan 25–31", title: "Kubernetes architecture & core objects",
      milestone: "Orderly on 3-node kind; node-death timeline explained",
      topics: ["Control loop: API server → etcd → controllers → scheduler → kubelet", "Pods, ReplicaSets, Deployments", "StatefulSets", "Services & EndpointSlices", "ConfigMaps & Secrets", "Requests, limits, QoS", "Probes & failure semantics", "Graceful shutdown"],
      labs: ["L1 Infra on K8s", "L2 Services on K8s", "L3 Break it: node death & probe storms"] },
    { n: 8, phase: 4, dates: "Feb 1–7", title: "K8s networking, storage & delivery",
      milestone: "helm install orderly → system at localhost:8880 with policies & HPA",
      topics: ["Pod network & CNI", "kube-proxy & Service VIPs", "CoreDNS & ndots", "Ingress vs Gateway API", "NetworkPolicies", "PV / PVC / StorageClass", "Helm charts", "HPA & PDB", "Rolling / blue-green / canary", "RBAC & Pod Security"],
      labs: ["L1 Edge with Gateway API", "L2 Helm chart + policies + HPA", "L3 Break it: canary, rollback, default-deny"] },
    { n: 9, phase: 5, dates: "Feb 8–14", title: "Observability & troubleshooting",
      milestone: "3 injected incidents diagnosed from telemetry; postmortems written",
      topics: ["Signals & correlation", "W3C trace context through RabbitMQ", "Span links vs parents", "Collector pipelines & tail sampling", "RED / USE metrics, cardinality", "Prometheus & PromQL", "Grafana as code", "SLI / SLO / error budgets / burn rates"],
      labs: ["L1 End-to-end trace", "L2 Dashboards & SLOs", "L3 Incident drills"] },
    { n: 10, phase: 5, dates: "Feb 15–21", title: "CI/CD & production deployment",
      milestone: "Commit → scanned image → dev → prod by digest; rollback drill",
      topics: ["Build once, promote", "Testcontainers & contract tests", "Image tags vs digests", "Scanning, SBOM, signing", "Helm releases & rollback-on-failure", "Config & secrets management", "Expand/contract migrations", "Push vs GitOps", "IaC fundamentals"],
      labs: ["L1 CI pipeline", "L2 CD & promotion", "L3 Break it: bad release & secret rotation"] },
    { n: 11, phase: 6, dates: "Feb 22–28", title: "Advanced distributed systems",
      milestone: "CQRS read model via CDC; leader-elected jobs; restore drill",
      topics: ["CQRS", "Event sourcing", "CDC with Debezium", "Caching & invalidation, HybridCache", "Consistency models", "Multi-tenancy", "Distributed scheduling", "Leader election (Leases)", "HA / DR, RPO / RTO", "Load testing & bottlenecks"],
      labs: ["L1 CQRS via CDC", "L2 Caching + leader election", "L3 Break it: leader kill, restore drill"] },
    { n: 12, phase: 6, dates: "Mar 1–7", title: "Capstone: build, break, defend",
      milestone: "Capstone deployed by pipeline; chaos day 6/6; defense passed",
      topics: ["Clean rebuild from ADRs", "Pipeline deploy", "Chaos day", "Architecture document & deck", "Defense"],
      labs: ["L1 Build", "L2 Chaos day", "L3 Defense"] }
  ],

  /* Knowledge checkpoints: q, options, correct index, why */
  quizzes: {
    1: [
      { q: "Ordering copies a product's price into OrderLine at order time. What is this primarily?", o: ["Denormalisation for read performance", "Ordering taking ownership of the charged price: a deliberate consistency boundary", "A cache that should be invalidated when Catalog changes", "A violation of database-per-service"], a: 1, why: "The charged price is a fact Ordering owns. Catalog's list price may change later; the order must not." },
      { q: "Under PACELC, a service that reads from its own Postgres primary with no network partition is choosing…", o: ["PA/EL", "EC: consistency over latency in normal operation", "Nothing: PACELC only applies to partitions", "PC/EL"], a: 1, why: "The 'Else' branch is about normal operation: reading the primary gives strong consistency at some latency cost." },
      { q: "Two concurrent requests with the same Idempotency-Key both pass a SELECT check and insert. The most robust Postgres-only fix is…", o: ["Add a lock statement in C#", "Insert (claim) the key first and let the primary key constraint decide; store order + completion in one transaction", "Use SERIALIZABLE isolation on the SELECT only", "Retry the request on 500"], a: 1, why: "Claim-first turns the race into a constraint violation decided by the DB; in-memory locks fail across replicas." },
      { q: "Why must the idempotency record live in the same database as the order?", o: ["Performance", "So recording the result and creating the order can be one atomic transaction", "Because Redis is not durable", "To simplify backups"], a: 1, why: "Without atomicity, a crash between the two writes leaves an order with no record → duplicates on retry." }
    ],
    2: [
      { q: "Why does gRPC often load-balance poorly behind a Kubernetes ClusterIP Service?", o: ["gRPC uses UDP", "kube-proxy balances TCP connections, and gRPC multiplexes many calls over one long-lived HTTP/2 connection", "Protobuf is not supported by kube-proxy", "ClusterIP has no DNS"], a: 1, why: "L4 balancing pins all calls of a connection to one pod. Use client-side LB, an L7 proxy, or a mesh." },
      { q: "Which protobuf change is backward compatible?", o: ["Changing a field's number", "Reusing a removed field number", "Adding a new field with a new number", "Changing int32 to string"], a: 2, why: "The wire format keys fields by number; adding a new number is ignored by old readers." },
      { q: "A gRPC deadline is…", o: ["A local CancellationToken only", "An absolute point in time propagated to the server via the grpc-timeout header", "Equivalent to HttpClient.Timeout", "Only enforced by the client"], a: 1, why: "Deadlines travel with the call; servers can observe and propagate them downstream." },
      { q: "Which gRPC methods are safe to configure with automatic retries/hedging?", o: ["All of them", "Only idempotent ones", "Only streaming ones", "Only those with deadlines > 30s"], a: 1, why: "Retries and hedging may execute the call more than once." }
    ],
    3: [
      { q: "A RabbitMQ publisher confirm (basic.ack to the publisher) guarantees…", o: ["The message was consumed", "The broker has taken responsibility for the message (e.g. persisted to a quorum)", "Exactly-once delivery", "The message was routed to at least one queue"], a: 1, why: "Routing failures need mandatory + basic.return; consumption is a separate ack." },
      { q: "Effectively-once processing is achieved by…", o: ["Exactly-once delivery from the broker", "At-least-once delivery + idempotent handling (e.g. Inbox table in the same transaction as the effect)", "Disabling acks", "Using a single consumer"], a: 1, why: "Duplicates are inevitable; make their effect a no-op." },
      { q: "The Outbox pattern fixes which problem?", o: ["Slow consumers", "The dual write: DB commit and message publish can't be atomic", "Message ordering", "Poison messages"], a: 1, why: "Write the message into the DB in the same transaction; relay it later." },
      { q: "Why is nack with requeue=true on every failure dangerous?", o: ["It deletes the message", "A poison message loops hot forever, burning CPU and blocking progress", "It disables confirms", "It breaks prefetch"], a: 1, why: "Use DLX + delayed retry queues + delivery limit + parking lot." }
    ],
    4: [
      { q: "Why is 2PC rarely used across microservices?", o: ["It's too new", "The coordinator is a blocking SPOF holding locks across the network, and many resources (brokers, APIs) can't participate", "It requires Kafka", "It only works with NoSQL"], a: 1, why: "Participants in the prepared state block until the coordinator returns." },
      { q: "In a saga, the pivot transaction is…", o: ["The first step", "The go/no-go point: once it commits, the saga must complete forward (later steps are retriable)", "Any compensation", "The step that sends the notification"], a: 1, why: "Steps before the pivot are compensatable; after it, retriable." },
      { q: "Payment authorizes successfully after the orchestrator already timed out and compensated. Best response?", o: ["Ignore it", "Treat it as a valid late event in the state machine: trigger a void/refund (or reconcile)", "Crash the orchestrator", "Retry the saga from step 1"], a: 1, why: "Late success after compensation needs its own compensation or a reconciliation path." },
      { q: "Where should saga timeouts live?", o: ["In-memory timers in the orchestrator", "As persisted data (deadline_at) or delayed messages, scanned by a single elected worker", "In the client", "In RabbitMQ consumer prefetch"], a: 1, why: "In-memory timers die with the process; persisted deadlines survive crashes and scale-out." }
    ],
    5: [
      { q: "Recommended composition order (outer → inner)?", o: ["Retry → breaker → total timeout", "Rate limiter → total timeout → retry → circuit breaker → attempt timeout", "Breaker → retry → rate limiter", "Attempt timeout → retry → total timeout"], a: 1, why: "This is the shape of AddStandardResilienceHandler: each layer sees what it needs." },
      { q: "A retry storm happens when…", o: ["Circuit breakers open", "Multiple layers each retry, multiplying load on an already failing dependency", "Retries use jitter", "Timeouts are too long"], a: 1, why: "3 layers × 3 retries = 27× amplification. Use retry budgets and retry at one layer." },
      { q: "Why isn't a Redis SET NX PX lock safe for correctness on its own?", o: ["Redis is slow", "A paused/slow holder can outlive its lease while another client acquires it; without fencing tokens the resource can't reject the stale holder", "Redis has no TTL", "It only works with Redlock"], a: 1, why: "Leases expire by time; correctness needs the resource to verify a monotonic token." },
      { q: "Liveness probe checks the database. The DB blips for 30s. Likely outcome?", o: ["Nothing", "All pods restart at once, turning a DB blip into a full outage", "Pods become unready only", "HPA scales up"], a: 1, why: "Liveness restarts containers; dependency checks belong (carefully) in readiness, not liveness." }
    ],
    6: [
      { q: "What actually isolates a container process?", o: ["A hypervisor", "Linux namespaces (view) + cgroups (resources), started by runc", "Docker Desktop", "The image format"], a: 1, why: "Containers are processes; isolation is kernel features." },
      { q: ".NET in a container with a 512 MiB memory limit defaults its GC heap hard limit to roughly…", o: ["512 MiB", "75% of the limit (~384 MiB)", "Unlimited", "50 MiB"], a: 1, why: "GCHeapHardLimit defaults to 75% of the cgroup limit when one is set." },
      { q: "Main benefit of chiseled .NET images?", o: ["Faster JIT", "Minimal attack surface: no shell or package manager, non-root by default, smaller", "Windows support", "Native AOT included"], a: 1, why: "Less in the image means fewer CVEs and less for an attacker to use." },
      { q: "Safest way to use a secret during docker build?", o: ["ARG", "ENV", "RUN --mount=type=secret", "COPY then rm"], a: 2, why: "ARG/ENV/COPY persist in layers or history; secret mounts don't." }
    ],
    7: [
      { q: "Which component decides which node a Pod runs on?", o: ["kubelet", "kube-scheduler (filter + score, then bind)", "etcd", "kube-proxy"], a: 1, why: "The scheduler writes the binding; the kubelet on that node then starts it." },
      { q: "A failing readiness probe causes…", o: ["Container restart", "Removal from Service endpoints, with no restart", "Pod deletion", "Node drain"], a: 1, why: "Only liveness restarts; readiness gates traffic." },
      { q: "Memory limit exceeded → ?", o: ["CPU throttling", "OOMKill of the container", "Pod becomes unready", "Nothing until eviction"], a: 1, why: "Memory is incompressible; exceeding the limit kills. CPU over limit is throttled." },
      { q: "Why might StatefulSet pods not be recreated quickly after a node dies?", o: ["Bug", "At-most-one identity guarantee: K8s won't start postgres-0 elsewhere until the old one is confirmed gone", "They use DaemonSets", "PVCs are deleted"], a: 1, why: "Two pods with the same identity and storage could corrupt data." }
    ],
    8: [
      { q: "A ClusterIP is…", o: ["A real NIC on a node", "A virtual IP implemented by kube-proxy rules (or eBPF) that DNAT to endpoints", "The pod IP of the first replica", "A DNS-only name"], a: 1, why: "No process listens on the ClusterIP; traffic is rewritten." },
      { q: "Why does the program use Gateway API rather than ingress-nginx?", o: ["Ingress is faster", "ingress-nginx was retired (EOL Mar 2026); Gateway API is the successor with richer, role-oriented routing", "Gateway API needs no controller", "kind doesn't support Ingress"], a: 1, why: "Gateway API supports weights, header matching, gRPC routes and cross-namespace delegation." },
      { q: "After applying a default-deny NetworkPolicy (ingress+egress), the most common first breakage is…", o: ["Image pulls", "DNS resolution (egress to CoreDNS on 53)", "kubectl logs", "Probes from the kubelet"], a: 1, why: "Allow egress to kube-dns explicitly." },
      { q: "HPA scales Ordering from 2 to 8 pods but p99 doesn't improve. Most likely?", o: ["HPA is broken", "The bottleneck is downstream (DB pool, Catalog, broker) not Ordering CPU", "Too many pods", "metrics-server down"], a: 1, why: "Scaling the wrong tier moves the bottleneck and can make it worse." }
    ],
    9: [
      { q: "How does a trace continue across RabbitMQ with raw RabbitMQ.Client?", o: ["Automatically", "Inject traceparent into message headers on publish; extract on consume and start a span (parent or link)", "Via correlation IDs only", "It can't"], a: 1, why: "Messaging needs explicit propagation unless instrumentation does it." },
      { q: "Why never use order IDs as Prometheus labels?", o: ["They're secret", "Unbounded cardinality: one time series per value", "PromQL can't parse GUIDs", "Grafana limits"], a: 1, why: "Use exemplars/traces for per-request detail." },
      { q: "A 99.9% monthly SLO gives an error budget of about…", o: ["4.3 min", "43 min", "7.2 h", "1 day"], a: 1, why: "0.1% of ~43 200 minutes ≈ 43 minutes." },
      { q: "Tail sampling is preferred over head sampling when…", o: ["Traffic is tiny", "You want to keep all errors and slow traces while dropping most normal ones", "You can't run a collector", "You need lower memory"], a: 1, why: "Only after the trace completes do you know it was slow or failed." }
    ],
    10: [
      { q: "'Build once, promote many' means…", o: ["One pipeline per environment", "The same image digest is deployed to each environment; only config differs", "Rebuild for prod with optimisations", "Use the latest tag"], a: 1, why: "What you tested is exactly what you ship." },
      { q: "Safe rollback with schema changes relies on…", o: ["Down migrations", "Expand/contract: each schema version works with both old and new code", "Database snapshots per deploy", "Feature flags only"], a: 1, why: "Rollback then = redeploy the previous image." },
      { q: "helm upgrade --rollback-on-failure (Helm 3: --atomic) does what on failure?", o: ["Nothing", "Rolls back to the previous release automatically", "Deletes the namespace", "Retries forever"], a: 1, why: "Combined with --wait, failed readiness triggers rollback." },
      { q: "A key advantage of GitOps (Argo CD/Flux) over push pipelines?", o: ["Faster builds", "Continuous drift detection and reconciliation from git; cluster pulls, so CI needs no cluster credentials", "No YAML", "Free hosting"], a: 1, why: "The desired state is in git and continuously enforced." }
    ],
    11: [
      { q: "CDC events differ from domain events because…", o: ["They're faster", "They describe row changes, not business intent", "They can't be ordered", "They need Kafka"], a: 1, why: "That's why the outbox-via-CDC variant publishes an explicit outbox row." },
      { q: "Event sourcing is a poor fit when…", o: ["Audit trails matter", "The domain is simple CRUD, the team is new to it, or hard-delete/erasure requirements dominate", "You need temporal queries", "You use Postgres"], a: 1, why: "It adds projections, versioning and replay complexity." },
      { q: "Kubernetes leader election uses…", o: ["etcd directly from the app", "A coordination.k8s.io Lease object with holder identity and renew time", "A Redis key", "StatefulSet ordinal 0"], a: 1, why: "client libraries renew the Lease; others take over after it expires." },
      { q: "RPO is…", o: ["Time to restore service", "Maximum acceptable data loss, measured in time", "Replication factor", "Recovery point in the code"], a: 1, why: "RTO is time to recover; RPO is how much data you can lose." }
    ],
    12: [
      { q: "In the defense, the strongest evidence that the saga design holds is…", o: ["The diagram", "Recorded chaos-day runs with a reconciliation report showing 0 inconsistent orders", "Unit test count", "Code coverage"], a: 1, why: "Evidence under failure beats assertions." },
      { q: "If YARP only routes after Week 8, the principled move is…", o: ["Keep it anyway", "Collapse routing into Gateway API and keep YARP only if it owns API concerns", "Replace Gateway API with YARP", "Add a second YARP"], a: 1, why: "Every hop must earn its latency and operational cost." },
      { q: "For 10× traffic, the first thing to establish is…", o: ["More pods", "Where the bottleneck moves (DB, broker, downstream), using load tests and saturation metrics", "A bigger cluster", "Switch to Kafka"], a: 1, why: "Scale the constraint, not the convenient tier." },
      { q: "A capstone service fails readiness after rollout. With --rollback-on-failure and expand/contract, the user impact is…", o: ["Full outage", "None/minimal: the rollout halts, old pods keep serving, Helm rolls back", "Data loss", "Schema corruption"], a: 1, why: "maxUnavailable + readiness gates + automatic rollback contain bad releases." }
    ]
  }
};
