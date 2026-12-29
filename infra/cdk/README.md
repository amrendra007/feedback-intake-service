# AWS infrastructure (synthesis only)

From the repository root, run `npm ci` followed by `npm run infra:synth`. The template is generated in `infra/cdk/cdk.out/`. Do not bootstrap or deploy for this exercise.

## Design

A single Node.js 22 EC2 instance serves the compiled React dashboard and NestJS API on the same port (3000). A public subnet supplies internet egress without NAT. There are no inbound rules or SSH keys. Authorized operators would access it through Systems Manager port forwarding. The startup script runs the service as a non-root user and fetches the API key at runtime.

## Deployment inputs (not provisioned)

| Parameter | Prerequisite |
| --- | --- |
| ArtifactBucketName | Existing same-region private S3 bucket, encrypted with SSE-S3. |
| ArtifactObjectKey | Immutable release archive, e.g. `releases/<commit>.tar.gz`. |
| OpenAiSecretArn | Existing same-region Secrets Manager secret containing the plain API key, using the AWS-managed key. |

The release archive must contain the built API, web and contracts directories, package manifests, lockfile and production dependencies prepared on Linux x86-64 with Node.js 22. Archive the project contents without an enclosing folder, preserve workspace symlinks, and keep files readable by the service user. Exclude secrets and Git metadata. The standard AL2023 AMI must have AWS CLI and SSM Agent installed.

## Promotion and rollback

In a future authorized deployment, build and test a Git revision, upload an immutable release archive, provision or explicitly replace the instance with the selected artifact, and verify the service over SSM. Roll back by replacing the instance using the previous release key. Parameter-only updates do not guarantee user data reruns. CDK deployment would require bootstrap and suitable IAM permissions.

No AWS resources are created by this exercise. A single instance is intentionally not highly available, and every restart or replacement loses in-memory records. Before a public production release, add durable storage, authentication, TLS and operational controls.
