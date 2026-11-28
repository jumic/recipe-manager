# Local testing is hybrid, not a full local emulation of the stack

We do not run the whole stack in one local emulator. Fast tests call Lambda handlers directly with fake JWT claims against DynamoDB and S3 in AWS Emulator (Docker Compose); the Angular app runs on its dev server against a local API. Cognito, CloudFront (incl. signed cookies) and Bedrock are exercised only in the real dev account. A non-blocking CI job deploys the CDK app to AWS Emulator as a smoke test.

## Considered Options

- **LocalStack**: since March 2026 the free community edition is gone; Cognito, API Gateway HTTP API and CloudFront need a paid plan (from $39/month). Rejected on cost for a private project.
- **AWS Emulator for everything**: official and free, but launched 2026-11-11; Cognito/CloudFront behaviour is unverified, state is in-memory only. Revisit as it matures.
- **Floci / MiniStack**: community emulators claiming full coverage, self-reported only.
