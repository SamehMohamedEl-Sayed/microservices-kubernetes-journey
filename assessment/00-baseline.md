# A00: Baseline assessment (≈45 min)

Answer briefly, from memory, no searching. "I don't know" or "I've used it but couldn't explain it" is a
useful answer: it tells the mentor which weeks to compress and which to expand. Write under each question
or paste your answers into a session.

## Experience facts
1. Largest microservice system you've worked on: number of services, team count, traffic, messaging style?
2. Have you run workloads on Kubernetes in production? Which parts did *you* own (manifests, Helm, cluster, none)?
3. gRPC in production: never / tried / shipped? Messaging library: raw RabbitMQ.Client, MassTransit, NServiceBus, other?
4. Have you implemented a saga or outbox yourself, or used one someone else built?
5. Realistic hours per week for this track, given the AI Engineering track runs in parallel until Feb 4?

## Architecture & consistency
6. Ordering must reserve stock in Inventory and charge Payment. Sketch two designs (sync vs async) and name the one
   failure mode each handles worse.
7. What is the difference between *temporal* coupling and *data* coupling? Give a concrete example of each from a past system.
8. CAP says you pick two. Why is that framing misleading, and what does PACELC add?
9. A client retries `POST /orders` after a timeout. Describe how to make it safe end to end, including what you store, where, and for how long.

## Messaging
10. RabbitMQ: what does a publisher confirm guarantee, and what does it *not* guarantee?
11. Explain why "exactly-once delivery" is impossible but "effectively-once processing" is achievable.
12. Outbox pattern: what exact failure does it fix, and what new problem does it introduce?

## Resilience
13. Retry + circuit breaker + timeout: in what order do you compose them, and why?
14. Describe a retry storm. What two mechanisms prevent it?
15. Why is a Redis-based distributed lock unsafe for correctness without fencing tokens?

## Kubernetes & containers
16. You `kubectl apply` a Deployment. List every component that acts on it until a container is running.
17. Readiness vs liveness vs startup probe: give one misconfiguration of each that caused (or could cause) an outage.
18. A pod is `OOMKilled` but the .NET app's own memory metrics look fine. What's going on?
19. How does a request to `http://catalog.orderly.svc.cluster.local` reach a pod? Name each hop.
20. Ingress vs Gateway API vs an API gateway like YARP: where does each belong?

## Observability & delivery
21. How does a trace ID get from an HTTP request, through a RabbitMQ message, into a consumer's span?
22. Define an SLO for Orderly's checkout and the alert you'd page on.
23. Describe a safe rollback for a release that included a database migration.

## Self-rating (0–4: none · aware · can use with help · independent · can design & teach)
| Area | Rating |
| --- | --- |
| Service decomposition & DDD in distributed systems | |
| gRPC & Protobuf | |
| RabbitMQ internals & reliable messaging | |
| Sagas / distributed transactions | |
| Resilience patterns (Polly v8) | |
| Docker internals & image hardening | |
| Kubernetes architecture & core objects | |
| K8s networking, storage, Helm | |
| OpenTelemetry / Prometheus / Grafana | |
| CI/CD for containers & K8s | |
| CQRS / event sourcing / CDC | |

**Scoring guide (mentor):** a rating of 3+ with a solid answer → that week is compressed to a 1-session refresh and
its time moves to Week 4 (sagas), Week 5 (resilience) or Week 8 (K8s networking).
