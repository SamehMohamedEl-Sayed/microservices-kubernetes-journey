# Week 7 · Kubernetes architecture and core objects

**Dates:** Jan 25–31 · **Phase:** 4 Containers & Kubernetes · **Builds on:** W6 images · **Cluster:** `scripts\cluster-up.ps1`

## 🎯 Outcomes
1. Narrate, component by component, what happens from `kubectl apply` to a ready pod, and when a node dies.
2. Run Orderly + Postgres + RabbitMQ + Redis on the 3-node kind cluster with correct probes, resources and config.
3. Choose Deployment vs StatefulSet vs Job, and requests/limits per workload, with reasons.
4. Implement graceful shutdown so rolling updates drop zero requests.

## 🧠 Go deep

### The control loop
```mermaid
sequenceDiagram
    autonumber
    participant U as kubectl
    participant API as kube-apiserver
    participant E as etcd
    participant DC as Deployment controller
    participant RS as ReplicaSet controller
    participant S as Scheduler
    participant K as kubelet (worker)
    U->>API: apply Deployment (authn → authz/RBAC → admission → validation)
    API->>E: persist (resourceVersion)
    DC-->>API: watch Deployment → create ReplicaSet
    RS-->>API: watch RS → create Pods (nodeName empty)
    S-->>API: watch unscheduled Pods → filter + score nodes → bind
    K-->>API: watch Pods bound to me → CRI: pull, sandbox, CNI, start containers
    K->>API: status: probes → Ready → EndpointSlice updated
```
- Everything is **level-triggered** reconciliation against desired state in etcd (Raft; the only stateful part).
- Node death: kubelet heartbeats (Lease objects) stop → node `NotReady` after ~40 s → pods tainted
  `node.kubernetes.io/unreachable` → evicted after `tolerationSeconds` (default 300 s!) → RS recreates elsewhere.
  StatefulSet pods are **not** recreated until the node is confirmed gone (at-most-one identity).

### Objects that matter
| Object | Key mechanics |
| --- | --- |
| Pod | Shared net/IPC namespace, pause container, init containers, sidecars (native since 1.29) |
| Deployment | ReplicaSet per template hash; `maxSurge`/`maxUnavailable`; revision history → rollback |
| StatefulSet | Stable name + DNS (`postgres-0.postgres`), ordered rollout, per-pod PVC via `volumeClaimTemplates` |
| Service | Label selector → EndpointSlices; ClusterIP virtual IP implemented by kube-proxy (iptables/IPVS/nftables) |
| ConfigMap / Secret | Env (snapshot at start) vs volume (eventually updated); Secrets are base64, not encrypted, unless etcd encryption + RBAC |
| Requests / limits | Requests → scheduling + CPU shares; limits → CFS throttling (CPU) / OOMKill (memory). QoS: Guaranteed, Burstable, BestEffort |
| Probes | **startup** gates the others; **readiness** removes from endpoints (never restarts); **liveness** restarts (dangerous) |

### Probe and shutdown rules for Orderly
- Liveness = process only (`/health/live`). **Never** include the DB: DB blip → every pod restarts → outage.
- Readiness = can serve now (`/health/ready`), but beware cascading unreadiness on shared dependencies.
- SIGTERM → endpoints removal races with in-flight requests: `preStop: sleep 5`, `HostOptions.ShutdownTimeout`,
  `terminationGracePeriodSeconds` > drain time.

### Deployment vs StatefulSet (and should Postgres be in K8s at all?)
Stateless services → Deployment. Brokers/DBs → StatefulSet **or** an operator (CloudNativePG, RabbitMQ Cluster
Operator) **or** a managed service. In production: managed DB unless you have a platform team. For learning: StatefulSet by hand once, then the operator.

## 🛠️ Labs
- **L1 · Infra on K8s (3 h):** Postgres StatefulSet + headless Service, RabbitMQ (Cluster Operator or StatefulSet), Redis;
  namespaces `orderly`, `orderly-infra`; Secrets from `.env`.
- **L2 · Services on K8s (3 h):** load images into kind (`kind load docker-image`), Deployments with probes,
  requests/limits, ConfigMaps, anti-affinity across `zone` labels, graceful shutdown.
- **L3 · Break it (2 h):** `docker stop orderly-worker` mid-load (node death: time each phase); bad liveness probe
  that checks the DB + stop Postgres (watch the restart storm); CPU limit too low → throttling → probe timeouts.

## 🎤 Interview
- "What happens, step by step, when a worker node loses power?"
- "Readiness vs liveness: give me a liveness probe that caused an outage."
- "Requests vs limits: why do many teams drop CPU limits but keep memory limits?"
- "Would you run Postgres in Kubernetes? Under which conditions?"

## ✅ Completion criteria
- [ ] Orderly end-to-end on kind (order placed through the gateway pod)
- [ ] Node-death timeline measured and explained
- [ ] Rolling update with 0 failed requests under load (k6 output)
- [ ] Checkpoint ≥ 80%

## 📚 Read
- kubernetes.io: *Cluster Architecture*, *Pod Lifecycle*, *Configure Liveness, Readiness and Startup Probes*, *Resource Management*
- *Kubernetes in Action* 2nd ed. (Lukša), chapters on controllers and pod lifecycle
