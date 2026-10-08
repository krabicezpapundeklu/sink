# Copilot instructions for sink

## Build, test, and lint workflow

- Rust backend:
  - Run the full test suite from the repo root: `cargo test`
  - Run one focused test by name: `cargo test test_get_entity_event_id` or `cargo test service::tests::test_get_item_type`
  - Build the binary: `cargo build`
  - Build a release binary: `cargo build --release`
  - Run the app locally: `cargo run -- --host 127.0.0.1 --port 8080 --db sink.db`
  - Format Rust code before finishing changes: `cargo fmt --all`

- Frontend in `web/`:
  - Install dependencies: `cd web && npm install`
  - Validate the Svelte/TypeScript app: `cd web && npm run check`
  - Lint/format the frontend: `cd web && npm run lint`
  - Build the frontend bundle: `cd web && npm run build`
  - Run the local web app for development: `cd web && npm run dev`

- Important note: `build.rs` runs `npm install` and `npm run build` for the `web/` app automatically when the Rust crate is built, and the built files are embedded into the binary via `rust-embed`. Treat the frontend as part of the Rust app build, not as a separate deploy target.

## High-level architecture

- `src/main.rs` contains the CLI entry point, startup logging, and repository/service bootstrapping.
- `src/server.rs` is the Axum HTTP layer. It serves the embedded Svelte frontend under `/sink/` and exposes the JSON APIs under `/sink/api`.
- `src/service.rs` is the normalization layer: it inspects inbound headers/body data, extracts system and item-type hints, and decides how captured data is classified before it reaches the repository.
- `src/repository.rs` owns the SQLite access and query-building logic. It builds queries for filtering/searching stored items and persists new records.
- `src/model.rs` contains the Rust data structures used for API payloads and database rows.
- `web/` is a Svelte app that queries the REST API and renders captured event data in the browser.
- The database schema and migrations live under `migrations/`; the app stores captured items, request bodies, and response metadata in SQLite tables such as `item`, `item_body`, and `item_header`.
- Runtime configuration, item detection patterns, and event classification data come from `item.types.json`, `event.types.json`, and `migrations/` rather than from ad hoc app code.

## Project-specific conventions

- Prefer the repository/service/model split: keep SQL and query construction in `repository.rs`, keep parsing/classification in `service.rs`, and keep DTOs in `model.rs`.
- When changing item classification or metadata extraction, update the matching tests in the same Rust module rather than adding unrelated test scaffolding.
- The project relies on a SQLite-backed “capture and inspect” workflow; filters are query-string driven and often parsed by `repository.rs` with custom tokenization (`QueryExpression`, `tokenize_query`). Keep the semantics aligned with the existing query syntax.
- `item.types.json` is a central source of truth for item classification. If a new payload pattern needs to be recognized, prefer updating the config data and the matching logic together.
- The frontend is built into `web/build` and then embedded in the Rust server. If you modify the Svelte app, expect the Rust build to regenerate the embedded assets automatically.

## Notes for future Copilot sessions

- The repo is a hybrid Rust + Svelte project; when investigating a behavior, check both the backend route/service logic and the frontend query path if the issue spans API data handling.
- Most of the domain logic is in the Rust crate rather than in the web app; the Svelte code is primarily for display and browsing, while the backend owns indexing, filtering, and persistence.
- The app is structured around an item capture model (`system`, `type`, `event_id`, `entity_event_id`, `headers`, `body`), so changes to interpretation of incoming payloads should be validated against that format.
