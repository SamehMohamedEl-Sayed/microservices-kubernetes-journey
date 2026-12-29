# Week 8 · Kubernetes networking, storage and delivery

**Dates:** Feb 1–7 · **Phase:** 4 Containers & Kubernetes · **Builds on:** W7 manifests

## 🎯 Outcomes
1. Trace a packet from client → edge → Service → pod, naming every translation.
2. Expose Orderly with **Gateway API** (and know Ingress, including why ingress-nginx was retired).
3. Lock down traffic with default-deny NetworkPolicies and least-privilege RBAC.
4. Package Orderly as a Helm chart; scale with HPA; roll out with rolling/blue-green/canary; roll back.

## 🧠 Go deep

### The network model
- Every pod gets a routable IP; pods talk without NAT (CNI's job: kindnet here, Calico/Cilium in prod).
- Service ClusterIP is **virtual**: kube-proxy programs iptables/IPVS/nftables DNAT to an endpoint; Cilium replaces it with eBPF.
- DNS: CoreDNS answers `svc.ns.svc.cluster.local`; `ndots:5` means `catalog` triggers several search-domain lookups (latency!).
- Headless Service → DNS returns pod IPs (StatefulSets, gRPC client-side LB from Week 2).

```mermaid
flowchart LR
    C[Browser :8880] --> N[kind node :80<br/>hostPort]
    N --> GW[Gateway controller pod<br/>Envoy/Traefik]
    GW -->|HTTPRoute /api| YS[Service orderly-gateway<br/>ClusterIP]
    YS -->|kube-proxy DNAT| YP[YARP pod]
    YP -->|DNS catalog.orderly| CS[Service catalog]
    CS --> CP1[catalog pod A]
    CS --> CP2[catalog pod B]
```

### Ingress vs Gateway API vs your API gateway
| | Ingress | Gateway API | YARP (in Orderly) |
| --- | --- | --- | --- |
| Layer | L7 HTTP, single resource | L4/L7, role-split: GatewayClass / Gateway / HTTPRoute / GRPCRoute | L7 app-level |
| Status | Frozen; **ingress-nginx retired (EOL Mar 2026)** | The successor; portable, expressive (weights, headers, gRPC) | Your code |
| Owns | TLS + host/path routing | TLS, routing, traffic splitting, cross-namespace delegation | Auth, aggregation, per-tenant rate limits, request shaping |
Decision for Orderly: Gateway API at the edge (TLS, routing, canary weights) + YARP for application concerns, or
collapse YARP into the Gateway if its job is only routing. ADR-0006.

### Storage
PV (actual disk) ← bound to → PVC (request) via StorageClass (dynamic provisioner; kind: `local-path`). Access
modes (RWO/RWX/RWOP), reclaim policy (`Delete` loses data!), `volumeBindingMode: WaitForFirstConsumer` for zone-aware scheduling.

### Delivery
- **Helm:** chart = templates + values; release = installed instance with revision history; `helm upgrade --install --rollback-on-failure` (Helm 4; `--atomic` in Helm 3);
  hooks (pre-upgrade migration Job); library chart for shared service templates; OCI registries.
- **HPA:** metrics-server → resource metrics; custom metrics (RabbitMQ queue depth) via KEDA. Scale-down stabilization.
  PodDisruptionBudgets protect availability during voluntary disruptions.
- **Strategies:** rolling (default) · blue/green (two Deployments, switch Service selector/route) · canary (HTTPRoute weights, or Argo Rollouts).
- **Security:** ServiceAccount per service, Role/RoleBinding least privilege, `automountServiceAccountToken: false`,
  Pod Security Standards `restricted`, NetworkPolicy default-deny + explicit allows (kindnet supports NetworkPolicy since kind 0.24).

## 🛠️ Labs
- **L1 · Edge (2.5 h):** install Envoy Gateway or Traefik via Helm; Gateway + HTTPRoute → Orderly on `http://localhost:8880`;
  GRPCRoute for an internal gRPC demo; compare with an Ingress resource.
- **L2 · Helm chart (3.5 h):** `deploy/helm/orderly` with a library template per service, values per env, migration hook;
  HPA on Ordering; PDBs; NetworkPolicies (default-deny + allows); ServiceAccounts + RBAC.
- **L3 · Break it (2 h):** canary a broken Ordering at 10% → detect → shift back; `helm rollback`; apply default-deny
  and debug what broke (DNS egress is the classic); delete a PVC with `Delete` reclaim and learn.

## 🎤 Interview
- "Walk me through every hop from a browser to a pod in Kubernetes."
- "Gateway API vs Ingress vs an application gateway: who owns what?"
- "Your HPA scales but latency doesn't improve. Why?"
- "How do you roll back a Helm release that ran a DB migration?"

## ✅ Completion criteria
- [ ] `helm install orderly deploy/helm/orderly` → working system at `http://localhost:8880`
- [ ] Default-deny NetworkPolicies with documented allow-list; RBAC per service
- [ ] HPA scaling demonstrated with k6; canary + rollback drill recorded
- [ ] ADR-0006 edge architecture · Checkpoint ≥ 80%

## 📚 Read
- gateway-api.sigs.k8s.io: *API overview*, *Migrating from Ingress*; kubernetes.io: *Services, Load Balancing, and Networking*, *Network Policies*
- helm.sh: *Chart best practices*; kubernetes.io: *Horizontal Pod Autoscaling*
