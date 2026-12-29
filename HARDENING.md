# Hardening

## Implemented

- Validate feedback before calling AI: reject missing, blank, oversized (over 2,000 trimmed characters) or invalid input with HTTP 400.
- Request strict structured AI output, but independently validate it with Zod before storage. Invalid, incomplete or refused output returns a controlled HTTP 502. The application generates the ID, timestamp and initial status only after validation.
- Bound the AI call with a configurable timeout (20 seconds by default) and cancellation. Return HTTP 504 on timeout and HTTP 502 on other provider failures, without exposing upstream details or automatically retrying. Failed requests leave existing records unchanged.
- Keep the API key server-side, separate feedback data from model instructions, and disable SDK logging. The UI prevents repeated submission while pending and retains feedback on failure.

## Verification

All eight automated tests pass: four acceptance scenarios from PLAN.md and four AI adapter tests covering structured requests, invalid responses, cancellation and upstream failure without retries. The first invalid-output test was committed failing before implementation. The dashboard was smoke-tested using the offline mock; the production build and CDK synthesis were checked locally.

No live AI call or AWS deployment was verified.

## Before production

- Add CI gates for type checking, tests, dependency/secret scanning and browser end-to-end tests; evaluate model accuracy and adversarial inputs with representative feedback.
- Add durable storage, authentication, authorization, TLS, rate limiting and appropriate feedback privacy controls.
- Add structured logs, metrics and alerts for latency, failures and AI usage without exposing sensitive feedback.
- Promote tested immutable releases through environments with approval, health checks and rollback; verify recovery and database durability.

These are intentional follow-ups, not implemented features. The four-to-five-hour exercise prioritizes the validated feedback flow and its key failure paths.
