# Resources

Curated: pick what the week README points to, don't read everything.

## Books
| Book | Use for |
| --- | --- |
| Martin Kleppmann, *Designing Data-Intensive Applications* (2nd ed. 2025) | Consistency, replication, streams: the vocabulary (W1, W3, W11) |
| Chris Richardson, *Microservices Patterns* | Sagas, outbox, CQRS as patterns with trade-offs (W3–W4, W11) |
| Sam Newman, *Building Microservices* (2nd ed.) | Boundaries, migration, organisational fit (W1) |
| Vlad Khononov, *Balancing Coupling in Software Design* | Coupling as a measurable design force (W1) |
| Michael Nygard, *Release It!* (2nd ed.) | Stability patterns and anti-patterns (W5) |
| Google, *Site Reliability Engineering* + *The SRE Workbook* (free online) | Overload, cascading failures, SLOs (W5, W9) |
| Marko Lukša, *Kubernetes in Action* (2nd ed.) | Control plane & controllers in depth (W7–W8) |

## Official docs (primary sources)
- .NET: learn.microsoft.com → gRPC on .NET · Resilience (Microsoft.Extensions.Resilience) · Containers · OpenTelemetry in .NET · HybridCache
- pollydocs.org · yarp (learn.microsoft.com/aspnet/core/fundamentals/servers/yarp)
- rabbitmq.com → Reliability guide, Confirms & Acks, Quorum queues, Streams
- kubernetes.io → Concepts · Tasks; gateway-api.sigs.k8s.io; kind.sigs.k8s.io; helm.sh
- opentelemetry.io → .NET, Collector; prometheus.io; grafana.com/docs
- debezium.io; temporal.io (for the W4 comparison); testcontainers.com

## Articles & talks
- Garcia-Molina & Salem, *Sagas* (1987) · Caitie McCaffrey, *Distributed Sagas* (talk)
- Daniel Abadi, *Consistency Tradeoffs in Modern Distributed Database System Design* (PACELC)
- Brandur Leach, *Implementing Stripe-like Idempotency Keys in Postgres*
- Marc Brooker, *Timeouts, retries, and backoff with jitter* (AWS Builders' Library), and *Avoiding insurmountable queue backlogs*
- Martin Kleppmann, *How to do distributed locking*
- Kubernetes blog, *Ingress NGINX Retirement* (Nov 2025)
