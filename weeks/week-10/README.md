# Week 10 · CI/CD and production deployment

**Dates:** Feb 15–21 · **Phase:** 5 Production engineering · **Builds on:** W6 images, W8 Helm chart, W9 SLOs

## 🎯 Outcomes
1. Design a pipeline that builds **once** and promotes the same image digest through environments.
2. Gate releases on tests (unit, Testcontainers integration, contract), scans and SLO health.
3. Release with Helm (push) and understand GitOps (pull) well enough to choose.
4. Manage config and secrets per environment without secrets in git or images; roll back safely.

## 🧠 Go deep
- **Pipeline shape:** PR (build, unit, integration with Testcontainers, contract tests, lint) → main (image build,
  SBOM, scan, sign, push by **digest**) → deploy `dev` → smoke + SLO check → manual approval → `prod`.
- **Testing services:** Testcontainers for Postgres/RabbitMQ; `WebApplicationFactory`; consumer-driven contracts
  (Pact) for REST and message contracts; the gRPC contract is the proto + `buf breaking` checks.
- **Images:** tag by git SHA, deploy by digest; `latest` is banned; registries (GHCR / ACR / local `kind` registry).
- **Supply chain:** Trivy/Grype scans (fail on critical), SBOM (Syft/BuildKit), cosign signatures, admission policy
  (Kyverno) that only admits signed images: optional stretch.
- **Config & secrets:** Helm values per env; External Secrets Operator ↔ Azure Key Vault in cloud, SOPS+age locally;
  never `--set password=...` in pipeline logs.
- **Promotion & rollback:** `helm upgrade --rollback-on-failure --wait` (Helm 4 name for Helm 3's `--atomic`), `helm rollback`; DB migrations with **expand/contract** so the
  previous version still works after a migration (rollback = redeploy old image, not "down" migrations).
- **Push vs GitOps:** Azure DevOps/GitHub Actions running `helm upgrade` vs Argo CD/Flux reconciling from a config repo
  (drift detection, auditability, pull-based security).
- **IaC fundamentals:** Terraform or Bicep for an AKS-shaped target (cluster, ACR, Key Vault, managed Postgres): read
  and plan only; no paid resources are created in this program.

## 🛠️ Labs
- **L1 · CI (3 h):** `azure-pipelines.yml` **and** an equivalent GitHub Actions workflow (both runnable; Azure DevOps
  free tier or self-hosted agent) with unit + Testcontainers tests, image build, Trivy scan, SBOM.
- **L2 · CD (3 h):** deploy to kind namespaces `orderly-dev` → `orderly-prod` with Helm, using a local registry;
  promotion by digest; post-deploy smoke test; Argo CD installed as a comparison.
- **L3 · Break it (2 h):** ship a release with a breaking migration and a failing readiness probe; prove `--rollback-on-failure`
  and the expand/contract approach save you; rotate a secret without downtime.

## 🎤 Interview
- "Why build once and promote, rather than build per environment?"
- "How do you roll back when the release included a schema migration?"
- "GitOps vs pipeline push: which would you pick for 40 services, and why?"
- "How do you keep secrets out of Helm values and pipeline logs?"

## ✅ Completion criteria
- [ ] Commit → scanned, signed image → dev → promoted to prod (same digest), documented run
- [ ] Rollback drill recorded; expand/contract migration demonstrated
- [ ] ADR-0007 delivery model (push vs GitOps) · Checkpoint ≥ 80%

## 📚 Read
- learn.microsoft.com: *Azure Pipelines YAML schema*, *Deploy to Kubernetes*; testcontainers.com .NET guides; argo-cd.readthedocs.io *Core concepts*
