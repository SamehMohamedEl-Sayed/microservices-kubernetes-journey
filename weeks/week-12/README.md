# Week 12 · Capstone: build, break, defend

**Dates:** Mar 1–7 · **Phase:** 6 Advanced & capstone · **Location:** [`capstone/`](../../capstone)

## 🎯 Goal
Rebuild Orderly **cleanly** from your ADRs, without copying `platform/` wholesale, then prove it under failure and defend it.

## Required architecture
| Capability | Requirement |
| --- | --- |
| Edge | Gateway API + YARP (or justified single layer), TLS, per-customer rate limiting |
| Services | ≥ 4 independent .NET services (Ordering, Catalog, Inventory, Payment, + Notification optional) |
| Communication | REST at the edge, gRPC internal queries, RabbitMQ events/commands |
| Data | Postgres database-per-service with separate credentials; Redis cache |
| Consistency | Orchestrated saga with compensation + timeouts; Outbox + Inbox; reconciliation job (leader-elected) |
| Resilience | Per-dependency pipelines; rate limiting; load shedding; chaos tests |
| Runtime | Hardened images; Helm chart; HPA; PDBs; NetworkPolicies; RBAC |
| Observability | OTel traces across HTTP/gRPC/RabbitMQ; RED dashboards; SLO + burn-rate alerts |
| Delivery | CI/CD pipeline with tests, scan, promote by digest, rollback |

## Plan for the week
| Day | Work |
| --- | --- |
| Mon–Wed | Build in `capstone/` from ADRs; reuse **libraries** you wrote, not services |
| Thu | Deploy via pipeline to kind `orderly-prod`; SLO dashboard green under k6 baseline load |
| Fri | **Chaos day** (scripted, recorded) |
| Sat | Architecture document + 10-slide deck |
| Sun | 30-min **defense** with the mentor as a principal engineer, then retro |

## Chaos day script (each: detect → contain → recover → explain)
1. Kill 50% of Ordering pods during load.
2. Partition RabbitMQ (NetworkPolicy deny) for 2 min.
3. Postgres latency +800 ms via Toxiproxy for the payment DB.
4. Poison message on `inventory.reserve`.
5. Roll out a version with a broken readiness probe and a breaking migration.
6. Delete the saga timeout leader pod mid-flight.
Each must end with: SLO impact quantified, 0 inconsistent orders (reconciliation report), timeline in the postmortem.

## Defense topics (be ready for all)
Boundaries & data ownership · consistency per interaction · why saga orchestration · outbox choice · resilience
numbers and how you chose them · scaling strategy (what scales on what metric, where the bottleneck moves) ·
failure handling evidence · security model · delivery & rollback · what you'd change for 10× traffic or 50 teams.

## ✅ Completion criteria
- [ ] `helm install` from the pipeline → working system
- [ ] Chaos day: 6/6 scenarios recovered, recorded, 0 inconsistent orders
- [ ] `capstone/ARCHITECTURE.md` + ADR index + deck
- [ ] Defense passed · final retro in PROGRESS.md
