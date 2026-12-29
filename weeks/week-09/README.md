# Week 9 · Observability and troubleshooting

**Dates:** Feb 8–14 · **Phase:** 5 Production engineering · **Builds on:** ServiceDefaults OTel (since W1), W8 cluster
**Stack:** OpenTelemetry .NET + Collector → Jaeger (traces) · Prometheus (metrics) · Grafana (dashboards) · Loki or your ELK (logs)

## 🎯 Outcomes
1. Follow one checkout across gateway → ordering → catalog (gRPC) → RabbitMQ → inventory/payment in a single trace.
2. Build RED dashboards and an SLO with multi-window burn-rate alerts.
3. Diagnose injected incidents from telemetry alone: metrics → exemplar → trace → logs.

## 🧠 Go deep
- **Signals:** traces (causality), metrics (aggregates, cheap, alertable), logs (detail), profiles (where CPU goes).
  Correlation is the point: `trace_id` in every log line, exemplars on histograms.
- **Context propagation:** W3C `traceparent`/`tracestate` + `baggage`. HTTP and gRPC are instrumented automatically;
  **RabbitMQ is not** (with raw RabbitMQ.Client you inject/extract into message headers yourself via `Propagators.DefaultTextMapPropagator`).
  Async consumers: new span with a **link** to (or parent of) the producer span: know when to use which.
- **Correlation ID vs trace ID:** business correlation (order ID, saga ID) as span attributes / baggage, not a replacement for tracing.
- **Collector pipeline:** receivers → processors (memory_limiter, batch, attributes, **tail_sampling** keep errors + slow) → exporters.
  Agent vs gateway deployment in K8s.
- **Metrics:** RED (rate, errors, duration) for services, USE (utilization, saturation, errors) for resources;
  histograms + PromQL `histogram_quantile`; cardinality explosions (never put order IDs in labels).
- **SLI/SLO/SLA:** SLI = good events / valid events; SLO = target over a window (99.5% of checkouts < 800 ms over 28 d);
  error budget; **burn-rate alerts** (fast: 14.4× over 1 h & 5 m; slow: 6× over 6 h & 30 m). SLA = contract with penalties.
- **Health checks** are not monitoring: they answer "route traffic to me?", not "is the system healthy?".

```mermaid
flowchart LR
    S[.NET services<br/>OTel SDK] -->|OTLP| COL[OTel Collector]
    COL -->|traces| J[Jaeger]
    COL -->|remote write| P[Prometheus]
    COL -->|logs| L[Loki / Elasticsearch]
    P --> G[Grafana]
    J --> G
    L --> G
    G -->|alerts| A[Alertmanager / Grafana alerting]
```

## 🛠️ Labs
- **L1 · End-to-end trace (3 h):** propagate context through RabbitMQ (inject/extract), custom `ActivitySource` for
  saga steps with saga ID attribute, custom metrics (`orders_placed_total`, saga duration histogram).
- **L2 · Dashboards & SLOs (3 h):** Grafana dashboard as code (provisioned JSON): RED per service, RabbitMQ depth,
  saga outcomes; SLO + burn-rate alert rules.
- **L3 · Incident drills (2 h):** the mentor injects 3 unknown faults (e.g. slow query, poison message, gRPC deadline
  misconfig). You diagnose from telemetry only; write a 1-page postmortem each.

## 🎤 Interview
- "How does a trace survive a message broker?"
- "Design SLOs for checkout. What do you alert on and why not on CPU?"
- "Tail sampling vs head sampling: trade-offs?"
- "p99 doubled after a deploy; walk me through your first 10 minutes."

## ✅ Completion criteria
- [ ] One trace spans ≥ 5 services incl. a RabbitMQ hop (screenshot in notes)
- [ ] Dashboards + SLO alerts provisioned as code
- [ ] 3 postmortems written · Checkpoint ≥ 80%

## 📚 Read
- opentelemetry.io: *.NET instrumentation*, *Context propagation*, *Collector configuration*; Google SRE workbook ch. 2 & 5 (SLOs, alerting on SLOs)
