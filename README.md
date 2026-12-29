# Feedback Intake Service

A small TypeScript application for submitting freeform customer feedback, extracting structured content with AI, and reviewing records and category counts in a dashboard.

## Run locally

Prerequisites: Node.js 22 or later and npm.

From the repository root:

```sh
npm ci
cp .env.example .env
npm run build
npm run start:api
```

Open http://localhost:3000 to submit feedback and view the dashboard.

For development, run `npm run dev:api` and `npm run dev:web` in separate terminals and open the Vite URL (normally http://localhost:5173). Keep the API on port 3000 for the development proxy.

### AI configuration

The supplied `.env.example` explicitly enables `AI_PROVIDER=mock`. This deterministic, keyword-based extractor is an offline stand-in, **not an AI model**, and requires no API key.

To use the real OpenAI extraction, edit your local `.env`:

```dotenv
AI_PROVIDER=openai
OPENAI_API_KEY=your_api_key
OPENAI_MODEL=your_supported_model
AI_TIMEOUT_MS=20000
PORT=3000
```

Set `OPENAI_MODEL` to a model available to your OpenAI account that supports structured output through the Responses API. Keep the API key server-side and restart the API after changing configuration. There is no automatic fallback to the mock. The live provider requires credentials and has not been verified against a real account.

## Application flow

Feedback input → request validation → one AI extraction → Zod output validation → application-generated metadata → in-memory repository → dashboard.

## API

| Method | Endpoint | Response |
| --- | --- | --- |
| POST | `/feedback` | 201 — created record |
| GET | `/feedback` | 200 — array of records |
| GET | `/feedback/:id` | 200 — one record, or 404 if missing |

Example:

```sh
curl http://localhost:3000/feedback \
  -H 'Content-Type: application/json' \
  -d '{"text":"The application crashes when I save a report."}'
```

The response contains `id`, `submittedAt`, `category`, `sentiment`, `severity`, `summary`, `suggestedAction` and `status`.

Invalid input returns 400; invalid AI output or provider failure returns 502; provider timeout returns 504. Failed submissions do not modify stored records.

## Tests and infrastructure

```sh
npm test
npm run infra:synth
```

The tests use controlled AI responses (no external API calls). All four acceptance scenarios in [PLAN.md](PLAN.md) are covered, plus four AI adapter tests.

CDK synthesis generates a CloudFormation template locally; it does not deploy AWS resources. See [infra/cdk/README.md](infra/cdk/README.md) for infrastructure, promotion and rollback.

## Scope and limitations

- Records are stored in memory and lost when the process restarts.
- No authentication, persistent database or production deployment.
- [PLAN.md](PLAN.md) — scope and acceptance criteria.
- [HARDENING.md](HARDENING.md) — resilience and production follow-ups.
- [DECISIONS.md](DECISIONS.md) — engineering trade-offs and AI assistance.
