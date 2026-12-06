import { describe, expect, it } from 'vitest';
import { anna, type Claims, request } from './testing/api-harness.ts';

describe('GET /api/me', () => {
  it("returns the signed-in Member's identity from the token claims", async () => {
    const response = await request('GET', '/api/me', { as: anna });

    expect(response).toMatchObject({
      status: 200,
      body: { id: '7f3c-anna', email: 'anna@example.com' },
    });
  });

  it.each<[string, Claims | undefined]>([
    ['no validated token', undefined],
    // An access token: valid for the authorizer, but it carries no e-mail.
    ['a token without e-mail', { sub: '7f3c-anna', token_use: 'access' }],
  ])('rejects a request with %s as unauthorized', async (_, claims) => {
    const response = await request('GET', '/api/me', { as: claims });

    expect(response.status).toBe(401);
  });
});
