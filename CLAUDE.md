# Working on this repository

Instructions for AI coding assistants. Read [ROADMAP.md](ROADMAP.md) and [PROGRESS.md](PROGRESS.md) first.

## Context

The repository is a 12-week lab program on running .NET microservices in production conditions. The author is a
Lead .NET engineer with 10+ years of backend experience, so skip the basics: go to internals, failure modes,
trade-offs and evidence.

## Sessions

1. Check PROGRESS.md and the session file before you start.
2. Cover each topic in this order: concept, internals, diagram, .NET implementation, failure scenario, exercise.
3. The author writes the lab code. Review it for correctness under concurrency and partial failure first, then for
   design, then for style. Give hints before solutions.
4. At the end, update PROGRESS.md and write the next session file under `weeks/week-NN/sessions/`.
5. In milestone reviews, challenge every boundary, number and assumption.

## Rules

- Record only results that were measured. Never mark a lab as done without its evidence.
- Ports and containers are listed in environment/PORTS.md. Container names start with `orderly-`; the kind cluster is
  called `orderly`.
- Docker has about 7.7 GB on the development machine. Do not run the full Compose stack and a loaded kind cluster at
  the same time.
- Markdown is the source of truth. The guide is generated with `scripts/build-guide.ps1`.
- Prefer current stable versions and official documentation. Record significant choices as ADRs in
  `docs/architecture/adr/`.
- `platform/` is cumulative, `labs/` isolates one mechanism, and `capstone/` stays empty until Week 12.
