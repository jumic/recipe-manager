# The web app calls the API with the Cognito ID token

The SPA sends the Member's Cognito **ID token**, not the access token, as the bearer token to its own API. The HTTP API's JWT authorizer accepts it (its `aud` is the web app's client ID), and the API reads the Member's `sub` and `email` from its claims. Cognito's access token carries no e-mail, and the API needs it to say who a Member is.

## Considered Options

- **Access token plus a Pre Token Generation trigger** that adds the e-mail claim: the textbook OAuth split, but a second Lambda and a trigger only to copy one claim. Worth revisiting if the API ever serves a client other than this SPA, or needs OAuth scopes.
- **Access token, e-mail looked up per request** (`AdminGetUser`): an extra Cognito call and IAM permission on every request.

## Consequences

- `apps/web/src/app/auth/id-token.interceptor.ts` attaches the token to `/api/*` requests only.
- The API rejects a valid token without an e-mail claim (e.g. an access token) with 401.
