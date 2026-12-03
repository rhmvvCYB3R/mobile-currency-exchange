# Milestone M1 — Analysis & Design Report (Teaching Week 04)

**Subject:** Networking Issues in Mobile Systems (`NIMB2026`)  
**Project:** Project A — Mobile Currency Exchange System (**KIYU NBP**)  
**Authors:** Stoychev Kirilo, Rahimov Yusif  
**Supervisor:** Marcin Kacprowicz (UV)  
**Git Repository:** `https://github.com/rhmvvCYB3R/mobile-currency-exchange` *(verify exact submission revision via `git rev-parse --short HEAD`)*

---

## 1. Purpose & Topic Selection
This milestone documents the conceptual design, requirements, editable UML/ERD models, REST API contract, and mobile network-failure scenarios for **Project A: Mobile Currency Exchange System (KIYU NBP)**.

- **Objective:** Enable users to register, authenticate, fund a virtual `PLN` wallet (explicitly simulated), inspect live and historical National Bank of Poland (NBP) exchange rates, execute server-validated buy/sell currency exchanges, and continue safely under unreliable mobile connectivity.
- **Chosen Stack:** React Native (TypeScript / Expo), Java 21 / Spring Boot 3.4, PostgreSQL 16/17 + Flyway, NBP Web API (`https://api.nbp.pl/api`).

## 2. Deliverable Index in `milestones/m1/`
| Artefact | File | Description |
|---|---|---|
| **Design Report (Markdown & PDF)** | [M1_Design_Report.md](M1_Design_Report.md) / [M1_Design_Report.pdf](M1_Design_Report.pdf) | Full conceptual design summary and M1 checklist |
| **Full Conceptual Design Template** | [../../docs/conceptual-design.md](../../docs/conceptual-design.md) | 9-section conceptual design matching course template |
| **Editable Use Case Diagram** | [diagrams/use-case.mmd](diagrams/use-case.mmd) | Mermaid source for Use Case diagram (`UC1`–`UC9`) |
| **Editable Class Diagram** | [diagrams/class-diagram.mmd](diagrams/class-diagram.mmd) | Mermaid source for domain entities & backend services |
| **Editable ERD & DDL** | [diagrams/erd.mmd](diagrams/erd.mmd), [diagrams/schema.sql](diagrams/schema.sql) | Editable Mermaid ERD + PostgreSQL DDL |
| **Editable Architecture Diagram** | [diagrams/architecture-dataflow.mmd](diagrams/architecture-dataflow.mmd) | Client–Proxy–Service–DB–NBP data flow |
| **API Contract** | [api-contract.md](api-contract.md) | Endpoint methods, payloads, status codes, headers |
| **Network-Failure Scenarios** | [network-failure-scenarios.md](network-failure-scenarios.md) | Scenarios `NF-1`–`NF-7` (offline, timeout, retry, NBP outage) |

## 3. Summary of Requirements & Authoritative Boundary
- **Functional Scope:** Registration/login (`F1–F2`), simulated `PLN` top-up (`F3`), live/historical NBP rates (`F4–F5`), authoritative `BUY`/`SELL` (`F6–F7`), wallet overview & ledger (`F8–F9`), offline/retry resilience (`F10`), and `EN`/`PL` localization (`F11`).
- **Non-Functional Guarantees:** `BCrypt` + stateless JWT (`N2`), `NUMERIC(19,4)` fixed-point amounts + `PESSIMISTIC_WRITE` row locks (`N3`), `Idempotency-Key` SHA-256 deduplication (`N4`), bounded NBP timeouts + DB fallback (`N5`), and Flyway migrations (`N6`).
- **Shared Boundary:** The mobile client never supplies exchange rates or mutates balances locally; the Spring Boot service validates and persists every outcome in PostgreSQL.
