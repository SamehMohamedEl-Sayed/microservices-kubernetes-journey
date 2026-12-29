# Environment: install, run, clean up

## Prerequisites (installed by `scripts/setup.ps1` via winget if missing)
| Tool | Why | Install manually |
| --- | --- | --- |
| Docker Desktop (WSL2) | Containers, Compose, kind nodes | `winget install Docker.DockerDesktop` |
| .NET 10 SDK | Orderly services | `winget install Microsoft.DotNet.SDK.10` |
| kubectl | Cluster CLI | `winget install Kubernetes.kubectl` |
| kind | Local multi-node Kubernetes | `winget install Kubernetes.kind` |
| Helm 4 | Charts | `winget install Helm.Helm` |
| k9s (optional) | Terminal cluster UI | `winget install Derailed.k9s` |
Installed versions on this machine: [TOOLS.md](TOOLS.md).

## Layout
```
environment/
├── docker-compose.yml        profiles: (core) · observability · apps · chaos
├── .env.example → .env       generated with random passwords by setup.ps1 (git-ignored)
├── postgres/init/            creates one database + one login per service
├── observability/            otel-collector.yaml · prometheus.yml · grafana provisioning
├── kubernetes/               kind-cluster.yaml (1 CP + 2 workers) · smoke-test.yaml
├── PORTS.md                  every port and credential
└── TOOLS.md                  installed versions
```

## Run
| Goal | Command | RAM (approx.) |
| --- | --- | --- |
| Core infra | `scripts\infra-up.ps1` | ~600 MB |
| + Observability | `scripts\infra-up.ps1 -Observability` | +700 MB |
| + Orderly in containers | `scripts\infra-up.ps1 -Apps` | +400 MB |
| Kubernetes cluster | `scripts\cluster-up.ps1 [-Smoke]` | ~1.5 GB idle |
| Check | `scripts\verify-env.ps1` | – |

## Clean up
| Goal | Command |
| --- | --- |
| Stop containers, keep data | `scripts\infra-down.ps1` |
| Stop and delete all Orderly data volumes | `scripts\infra-down.ps1 -Purge` (asks for confirmation) |
| Pause the cluster (keeps state) | `scripts\cluster-down.ps1` |
| Delete the cluster | `scripts\cluster-down.ps1 -Delete` |
| Remove built images | `docker image rm orderly/gateway:dev orderly/catalog:dev orderly/ordering:dev` |
Nothing here touches the AI Engineering containers (`ai-eng-*`) or volumes.

## Troubleshooting
- **Docker pipe not found** (`dockerDesktopLinuxEngine`): Docker Desktop is stopped or restarting (it auto-updates). Start it and wait ~1 min.
- **NuGet 401**: a machine-wide private feed; `platform/nuget.config` already limits restores to nuget.org.
- **Port in use**: `Get-NetTCPConnection -LocalPort 15432 | Select OwningProcess` → see PORTS.md.
- **kind/helm not found right after install**: open a new terminal (winget adds `%LOCALAPPDATA%\Microsoft\WinGet\Links` to PATH); the scripts add it for their own session.
- **Postgres init didn't run** (databases missing): init scripts only run on an empty volume → `scripts\infra-down.ps1 -Purge`, then up.
