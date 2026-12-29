# Docs: deep dives and decisions

Week READMEs teach; these folders hold the **durable reference** you write as you go (the mentor adds deep dives when a topic needs more than the week page).

| Folder | Holds | First content |
| --- | --- | --- |
| [architecture/](architecture/) | ADRs, Orderly diagrams, boundary docs | [ADR-0000](architecture/adr/0000-program-setup.md), ADR-0001 in Week 1 |
| [communication/](communication/) | gRPC contracts, event envelope & versioning rules | Weeks 2–3 |
| [saga/](saga/) | Saga state machines, failure matrix, reconciliation | Week 4 |
| [resilience/](resilience/) | Per-dependency resilience settings and the evidence for them | Week 5 |
| [kubernetes/](kubernetes/) | Cluster notes, networking walkthroughs, runbooks | Weeks 7–8 |
| [observability/](observability/) | SLOs, dashboards, alert rules, postmortems | Week 9 |
| [production/](production/) | Delivery model, rollback playbooks, DR drills | Weeks 10–11 |

Cross-cutting: [trade-offs.md](trade-offs.md): every "X vs Y" comparison in the program.
