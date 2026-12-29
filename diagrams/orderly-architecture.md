# Orderly: architecture diagrams

## Target system (end of Week 9)
```mermaid
flowchart TB
    subgraph Edge
      U[Client] --> GA[Gateway API<br/>Envoy/Traefik]
      GA --> GW[YARP gateway<br/>auth · rate limit]
    end
    subgraph Services
      GW -->|REST| ORD[Ordering<br/>saga orchestrator]
      GW -->|REST| CAT[Catalog]
      ORD -->|gRPC GetPrices| CAT
      ORD -->|gRPC| INV[Inventory]
      PAY[Payment]
      NOT[Notification]
    end
    subgraph Messaging
      MQ{{RabbitMQ<br/>orders.events · commands}}
    end
    ORD <-->|outbox / inbox| MQ
    INV <--> MQ
    PAY <--> MQ
    MQ --> NOT
    subgraph Data["Data (database-per-service)"]
      ODB[(ordering)]
      CDB[(catalog)]
      IDB[(inventory)]
      PDB[(payment)]
      R[(Redis cache)]
    end
    ORD --- ODB
    CAT --- CDB
    CAT -.- R
    INV --- IDB
    PAY --- PDB
    subgraph Obs[Observability]
      OC[OTel Collector] --> J[Jaeger]
      OC --> P[Prometheus] --> G[Grafana]
    end
    Services -.OTLP.-> OC
```

## Week 1 starting point (what `platform/` runs today)
```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant G as Gateway :8080 (YARP)
    participant O as Ordering :8082
    participant K as Catalog :8081
    participant ODB as ordering db
    C->>G: POST /ordering/orders (Idempotency-Key)
    G->>O: POST /orders
    O->>ODB: SELECT idempotency_records WHERE key
    loop each line (N+1!)
        O->>K: GET /products/{id}
        K-->>O: product + price
    end
    O->>ODB: INSERT order (+lines)   (tx 1)
    O->>ODB: INSERT idempotency_record (tx 2)   ⚠ not atomic with tx 1
    O-->>G: 201
    G-->>C: 201
```
