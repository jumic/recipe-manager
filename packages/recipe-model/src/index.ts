// The shared Recipe schema used by the web app and the API lives here.

/** A person who can sign in and use the Collection, as `GET /api/me` returns it. */
export interface Member {
  /** Cognito `sub` of the Member. */
  readonly id: string;
  readonly email: string;
}
