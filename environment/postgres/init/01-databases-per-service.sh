#!/bin/sh
# Database-per-service on ONE Postgres server (a dev-time compromise, see ADR-0000).
# Ownership is still enforced: each service gets its own database AND its own login,
# and cannot connect to another service's database.
set -e

for svc in catalog ordering inventory payment notification; do
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<-SQL
    CREATE ROLE ${svc}_svc LOGIN PASSWORD '${SERVICE_DB_PASSWORD}';
    CREATE DATABASE ${svc} OWNER ${svc}_svc;
    REVOKE CONNECT ON DATABASE ${svc} FROM PUBLIC;
    GRANT CONNECT ON DATABASE ${svc} TO ${svc}_svc;
SQL
done

# Week 11 CDC (Debezium) needs a replication-capable role on the ordering database.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname postgres <<-SQL
  ALTER ROLE ordering_svc REPLICATION;
SQL
