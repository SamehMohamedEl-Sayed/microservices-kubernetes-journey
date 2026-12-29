# labs/: isolated experiments

`platform/` is the cumulative system; **labs/** is for small, throwaway-but-kept experiments that isolate one
mechanism (e.g. a RabbitMQ prefetch benchmark, a protobuf compatibility test, a Redlock-vs-fencing demo).

Convention: `labs/wNN-short-name/` with a `README.md` that states the question, how to run it, and the result.

| Lab | Week | Question | Status |
| --- | --- | --- | --- |
| [w01-idempotency](../weeks/week-01/README.md#l2--fix-idempotency-3-h--core) | 1 | Is `POST /orders` safe under concurrent duplicates and crashes? (runs against `platform/`, script: `scripts/lab-w1-duplicate-submit.ps1`) | ⬜ |
| w02-proto-compat | 2 | Which protobuf changes break an old client? | ⬜ |
| w03-prefetch | 3 | How do prefetch and competing consumers affect throughput and fairness? | ⬜ |
| w05-fencing | 5 | Can a Redis lock be held twice? Does a fencing token save you? | ⬜ |
| w06-image-sizes | 6 | aspnet vs chiseled vs AOT: size, CVEs, startup | ⬜ |
