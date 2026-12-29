# Engineering decisions

| Decision | Rationale and trade-off |
| --- | --- |
| TypeScript, NestJS, React and MUI in one npm workspace | Familiar, typed tools and a simple dashboard. A modular single service avoids unnecessary distributed-system complexity. |
| Shared Zod contracts | One runtime contract for the API, AI extraction and UI. Structural validity is enforced, but it does not guarantee AI accuracy. |
| One synchronous OpenAI extraction, with a provider abstraction | Direct request/response keeps the workflow simple. Strict structured output plus independent validation protects storage. An explicit deterministic mock supports offline development without silently replacing the real provider. |
| In-memory repository | Meets the brief without database setup. Records are lost on restart and cannot be shared across instances. Only validated records are stored. |
| Targeted acceptance tests and incremental commits | Prioritize the successful flow and three important failure scenarios. Test-first commits demonstrate behavior before implementation. |
| AWS CDK with one EC2 instance | Serve the API and dashboard together, with no inbound access and runtime secret retrieval. This minimizes infrastructure but is not highly available. See `infra/cdk/README.md` for promotion and rollback considerations. |

## Limitations and next steps

The live OpenAI integration and configured model availability have not been verified against a real account. The mock is not an AI model. CDK was synthesized but not deployed; instance startup and rollback remain untested. The service has no persistent data store or application-level authentication, and the UI received a smoke test rather than a committed browser test suite. With more time, I would verify the live provider, evaluate extraction quality, and prioritize durable storage and the production safeguards in HARDENING.md.

## Human decisions and AI assistance

I directed the scope using the exercise brief, agreed the acceptance criteria, explicitly added invalid-input and provider-timeout scenarios, and kept development incremental and minimal. AI proposed technical choices and generated the scaffold, contracts, application code, tests and IaC. AI also ran local checks and resolved a structured-output schema compatibility issue. I guided the sequence through planning, execution and hardening.
