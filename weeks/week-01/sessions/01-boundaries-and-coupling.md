# W1 · Session 1 (Mon Dec 14): boundaries, coupling and the running system (~3 h)

## ⚡ Start (10 min)
- [ ] Baseline assessment answered? If not, do [assessment/00-baseline.md](../../../assessment/00-baseline.md) first (45 min)
- [ ] `scripts\infra-up.ps1`, then `scripts\verify-env.ps1` → all green
- [ ] Start the three services (3 terminals, from `platform/`):
  ```powershell
  dotnet run --project src/Orderly.Catalog.Api
  dotnet run --project src/Orderly.Ordering.Api
  dotnet run --project src/Orderly.Gateway
  ```
- [ ] First message to Claude: *"Microservices & Kubernetes session, Week 1 Session 1. Baseline answers: …"*

## 📖 Learn (60 min)
1. Week 1 README sections 1–2 (coupling, PACELC). Don't skim the tables: each row is an interview answer.
2. Read Abadi's PACELC paper (6 pages).
3. With the mentor: classify each of these as PA/EL, PC/EC etc.: Catalog reads, order placement, payment capture,
   order status page, inventory reservation. Write your answers; they go into ADR-0001.

## 🛠️ Build (90 min): Lab L1
1. `scripts\lab-w1-place-order.ps1` → note the order ID and the timing.
2. Open the code path: `Gateway` → `Ordering/Program.cs` → `CatalogClient` → `Catalog/Program.cs`.
3. Write `docs/architecture/orderly-place-order.md` with a Mermaid `sequenceDiagram` of the current flow.
   Annotate every arrow with: protocol · sync/async · coupling type · what happens if it fails.
4. Count hops for a 3-line order. Why is this an N+1, and which week fixes it?

## ✅ Check (15 min)
- Can you explain, without notes, why copying `UnitPrice` into `OrderLine` is a *feature*?
- Where in Orderly would you accept stale data, and for how long?

## 📝 Close
Tick L1 in the guide. Tell the mentor "end of session"; Session 2 is about idempotency.
