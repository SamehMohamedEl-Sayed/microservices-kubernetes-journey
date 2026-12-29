# W1 · Session 3 (Sat Dec 19): break the coupling, write ADR-0001, checkpoint (~3.5 h)

## 🛠️ Lab L3: Break it (90 min)
```powershell
# slow Catalog
Invoke-RestMethod -Method Post "http://localhost:8081/chaos?delayMs=3000"
Measure-Command { scripts\lab-w1-place-order.ps1 }
# flaky Catalog
Invoke-RestMethod -Method Post "http://localhost:8081/chaos?errorRate=0.5"
1..10 | ForEach-Object { scripts\lab-w1-place-order.ps1 -Quiet }
# back to normal
Invoke-RestMethod -Method Delete "http://localhost:8081/chaos"
```
Then stop Catalog (Ctrl+C) and place an order. Check `http://localhost:8082/health/ready`.

Record for each: latency seen by client · error seen by client · state left in Ordering's DB · what a user would experience.

## ✍️ ADR-0001 (60 min)
Create `docs/architecture/adr/0001-orderly-boundaries.md` from [the template](../../../docs/architecture/adr/template.md):
- Context: the Orderly domain (catalog, ordering, inventory, payment, notification)
- Decision: services, what each **owns** (data + invariants), how they talk, consistency per interaction
- Idempotency design (from L2)
- Consequences: what you've made harder, and what you'll do about it in Weeks 2–5
- Alternatives considered: modular monolith, shared database, merging Inventory into Catalog

## 🧪 Checkpoint (20 min)
Interactive guide → Checkpoints → Week 1. Target ≥ 80%.

## 🎤 Milestone review (30 min)
Tell Claude: *"Week 1 milestone review."* You present ADR-0001; the mentor plays a sceptical principal engineer.
