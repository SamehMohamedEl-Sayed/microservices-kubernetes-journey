# Week 6 · Advanced Docker

**Dates:** Jan 18–24 · **Phase:** 4 Containers & Kubernetes · **Builds on:** W1–5 Orderly services

## 🎯 Outcomes
1. Explain what a container *is* in kernel terms and debug one without `exec`-ing a shell into it.
2. Produce small, non-root, scanned, reproducible .NET images with fast cached builds.
3. Run the whole Orderly system with one Compose command, with correct startup ordering and health.
4. Size memory/CPU limits so the .NET GC and thread pool behave.

## 🧠 Go deep
- **Runtime stack:** docker CLI → dockerd → containerd → containerd-shim → runc → process in **namespaces**
  (pid, net, mnt, uts, ipc, user, cgroup) constrained by **cgroups v2** (memory.max, cpu.max). Docker Desktop runs
  all of this inside a WSL2 VM: that's why `localhost` behaves differently and why memory is capped at ~7.7 GB here.
- **Images:** content-addressed layers (overlayfs), manifests & index (multi-arch), BuildKit cache, `--mount=type=cache`
  for NuGet. Layer order = cache efficiency: restore before copy-source.
- **.NET base images:** `aspnet:10.0` (Debian, ~220 MB) vs `-alpine` vs **`-noble-chiseled`** (Ubuntu chiseled, no shell,
  no package manager, non-root by default, ~110 MB) vs **Native AOT** + `runtime-deps` chiseled (~30–40 MB; trade:
  reflection/EF limits, longer builds). `dotnet publish /t:PublishContainer` builds images without a Dockerfile.
- **Networking:** bridge network + embedded DNS (127.0.0.11) → service names; port publishing = DNAT; `host.docker.internal`.
- **Storage:** volumes (managed, fast) vs bind mounts (host path, slow on Windows via 9p) vs tmpfs.
- **Security:** non-root (`USER $APP_UID`), read-only root FS + tmpfs `/tmp`, drop all capabilities, no secrets in
  layers (`--mount=type=secret`), SBOM (`docker buildx --sbom`), provenance, Trivy/Docker Scout scanning.
- **Resources:** .NET reads cgroup limits: `GCHeapHardLimit` defaults to 75% of the memory limit; Server GC vs
  Workstation GC in small containers; `DOTNET_GCHeapCount`; CPU limit → `Environment.ProcessorCount` → thread pool.
- **Health:** Docker `HEALTHCHECK` vs Compose `healthcheck` vs K8s probes (different consumers, different semantics).
- **Troubleshooting:** `docker inspect`, `logs --since`, `events`, `stats`, `docker debug` / ephemeral debug container
  sharing the pid namespace (`--pid=container:x`), `nsenter` from the WSL VM, `dotnet-dump`/`dotnet-counters` in a sidecar.

## 🛠️ Labs
- **L1 · Image hardening (3 h):** rewrite all Dockerfiles: cache mounts, chiseled base, non-root, read-only FS.
  Compare size/CVE count/startup time for aspnet vs chiseled vs AOT (Catalog only).
- **L2 · Whole system Compose (2.5 h):** all services + infra + observability from one command
  (`infra-up.ps1 -Apps -Observability`), healthchecks with `depends_on: condition`, EF Core **migrations** as a
  one-shot migrator container (replace `EnsureCreated`).
- **L3 · Break it (2 h):** set Ordering `mem_limit: 128m` and load it → OOMKill; explain with `docker inspect` and
  `dotnet-counters`; fix with GC settings. Debug a chiseled container that has no shell.

## 🎤 Interview
- "What exactly is the difference between a container and a VM, in kernel terms?"
- "Your .NET pod is OOMKilled though the GC heap looks small. Causes?"
- "How do you get a secret into a build without leaking it into a layer?"
- "Chiseled vs Alpine vs AOT: how do you choose?"

## ✅ Completion criteria
- [ ] Every image < 120 MB, non-root, 0 critical CVEs (Trivy report committed)
- [ ] One command starts the full system healthy; migrations run as a job
- [ ] OOM lab written up with numbers
- [ ] Checkpoint ≥ 80%

## 📚 Read
- learn.microsoft.com: *Containerize a .NET app*, *.NET chiseled containers*, *Runtime configuration: GC in containers*
- docs.docker.com: *Build cache*, *Build secrets*, *Compose startup order*
