import type { APIGatewayProxyEventV2WithJWTAuthorizer, Context } from 'aws-lambda';
import { describe, expect, it } from 'vitest';
import { handler } from './handler.ts';

type Claims = Record<string, string>;

/** An HTTP API (payload v2) event as API Gateway sends it after the JWT authorizer. */
function apiEvent(method: string, path: string, claims?: Claims) {
  return {
    version: '2.0',
    routeKey: `${method} ${path}`,
    rawPath: path,
    rawQueryString: '',
    headers: { host: 'example.cloudfront.net' },
    isBase64Encoded: false,
    requestContext: {
      accountId: '000000000000',
      apiId: 'api',
      domainName: 'example.cloudfront.net',
      domainPrefix: 'example',
      http: { method, path, protocol: 'HTTP/1.1', sourceIp: '127.0.0.1', userAgent: 'test' },
      requestId: 'request',
      routeKey: `${method} ${path}`,
      stage: '$default',
      time: '29/Nov/2026:12:00:00 +0000',
      timeEpoch: 0,
      ...(claims && {
        authorizer: { principalId: '', integrationLatency: 0, jwt: { claims, scopes: null } },
      }),
    },
  } as unknown as APIGatewayProxyEventV2WithJWTAuthorizer;
}

const context = { awsRequestId: 'request', functionName: 'api' } as Context;

async function invoke(event: APIGatewayProxyEventV2WithJWTAuthorizer) {
  const response = await handler(event, context);
  return { status: response.statusCode, body: JSON.parse(response.body ?? 'null') as unknown };
}

describe('GET /api/me', () => {
  it("returns the signed-in Member's identity from the token claims", async () => {
    const response = await invoke(
      apiEvent('GET', '/api/me', {
        sub: '7f3c-member',
        email: 'anna@example.com',
        token_use: 'id',
      }),
    );

    expect(response).toEqual({
      status: 200,
      body: { id: '7f3c-member', email: 'anna@example.com' },
    });
  });

  it.each<[string, Claims | undefined]>([
    ['no validated token', undefined],
    // An access token: valid for the authorizer, but it carries no e-mail.
    ['a token without e-mail', { sub: '7f3c-member', token_use: 'access' }],
  ])('rejects a request with %s as unauthorized', async (_, claims) => {
    const response = await invoke(apiEvent('GET', '/api/me', claims));

    expect(response.status).toBe(401);
  });
});
