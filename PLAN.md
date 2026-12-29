# Feedback Intake Service — Plan

## Scope

Build a small TypeScript service that accepts freeform feedback, makes one AI model call to extract structured content, validates it with Zod, and stores the completed record in memory.

- Typed REST API using NestJS to submit, list and retrieve records.
- Minimal React dashboard displaying records and counts by category.
- Application-generated IDs, timestamps and initial status.
- Targeted acceptance tests and AWS CDK infrastructure definition, without deployment.

The exercise is timeboxed to 4–5 hours.

## Out of scope

Authentication, authorization, persistent storage, status editing, extensive UI work, exhaustive testing, containerization, CI, observability infrastructure and actual deployment.

## Risks

- Invalid or malformed AI output: validate before storage and return a controlled error.
- Invalid input or AI provider failure: handle errors without storing incomplete records.
- In-memory storage: records are lost on restart and are not shared across instances.

## Acceptance criteria

```gherkin
Scenario: Valid feedback produces a conforming record
  Given valid feedback text and a conforming AI response
  When the feedback is submitted
  Then the AI extractor is called once
  And the API returns HTTP 201 with a record conforming to the FeedbackRecord schema
  And the record has an application-generated ID, timestamp and new status
  And the record is stored and can be retrieved

Scenario: Invalid AI output is rejected
  Given valid feedback text and an AI response that violates the contract
  When the feedback is submitted
  Then the API returns HTTP 502 with a controlled error
  And no new record is stored
  And existing records remain unchanged

Scenario: Invalid feedback input is rejected
  Given a user submits empty, oversized or otherwise invalid feedback
  When the client submits the feedback
  Then the API returns HTTP 400
  And the extractor is not called
  And the repository remains unchanged

Scenario: AI provider timeout is handled gracefully
  Given a valid feedback submission
  And the AI provider exceeds the configured timeout
  When the client submits the feedback
  Then the API returns HTTP 504 with a controlled error
  And the repository remains unchanged
```

All four scenarios will have executable acceptance tests. At least one test will be written before the corresponding implementation.
