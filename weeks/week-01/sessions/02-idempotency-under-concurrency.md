# W1 · Session 2 (Wed Dec 16): idempotency under concurrency and crashes (~3.5 h)

## ⚡ Start
- [ ] Infra + 3 services running (see Session 1)
- [ ] Read Week 1 README §4 and Brandur Leach's idempotency-keys article (30 min)

## 🛠️ Build: Lab L2 ★
1. Reproduce:
   ```powershell
   scripts\lab-w1-duplicate-submit.ps1 -Parallel 20
   ```
   Record: orders created · status code histogram. Run it 3 times; results vary. Why?
2. Find bug #1 (race). Explain the interleaving that produces it as a numbered timeline of two requests.
3. Find bug #2 (partial failure). Prove it: temporarily `throw new Exception("crash")` after the first
   `SaveChangesAsync`, send once, remove the throw, resend with the same key. Count orders.
4. Fix (Postgres only, no locks in memory: there will be 3 replicas in Week 7):
   - claim the key **first** with an insert (status `in_progress`), let the PK decide the race
   - order insert + record completion in **one** transaction (`BeginTransactionAsync` or one `SaveChanges`)
   - `409` + `Retry-After: 1` while in progress; `422` on fingerprint mismatch
   - scope keys by `customerId`
   - decide: what happens to an `in_progress` record whose request crashed? (stale-claim takeover after N seconds)
5. Re-run the script 3×: exactly one order, no 500s.

## ✅ Check
- Why doesn't `SELECT ... FOR UPDATE` on the idempotency row solve the race on its own?
- Why must the key live in the **same** database as the order?
- What isolation level does Postgres default to, and does your fix depend on it?

## 📝 Close
Commit the fix with a message explaining both bugs. Tick L2.
