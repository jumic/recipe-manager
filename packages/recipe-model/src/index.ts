// The types the web app and the API share: the Recipe schema and the Member.

/** A person who can sign in and use the Collection, as `GET /api/me` returns it. */
export interface Member {
  /** Cognito `sub` of the Member. */
  readonly id: string;
  readonly email: string;
}
