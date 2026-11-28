# Import is asynchronous

`POST /api/imports` stores a pending Import record and invokes the Import Lambda asynchronously; the browser polls `GET /api/imports/{id}` until the record is `ready` or `failed`. Import records expire via DynamoDB TTL after one day.

API Gateway HTTP API has a hard 30 s integration timeout, while a Bedrock extraction takes 5–20 s and the first call with a new structured-output schema can take ~90 s to compile its grammar. A synchronous call would fail unpredictably; a Lambda Function URL would bypass the shared CloudFront/JWT setup.
