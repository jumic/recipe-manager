# Recipe images are protected with CloudFront signed cookies

Images are served from a private S3 bucket through CloudFront under `/images/*`, and that path requires CloudFront signed cookies. An authenticated API call issues the cookies to signed-in Members. We chose this over public-but-unguessable image URLs (simpler, no key management) because the Members want nothing in the Collection reachable without signing in.

## Consequences

- A CloudFront key pair per account is needed; the private key must be stored securely and rotated by hand.
- Cookies stay valid until they expire, even if a Member's Cognito account is disabled.
