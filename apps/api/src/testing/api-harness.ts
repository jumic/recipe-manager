import type { APIGatewayProxyEventV2WithJWTAuthorizer, Context } from 'aws-lambda';
import { handler } from '../handler.ts';

/** The JWT claims the HTTP API's authorizer passes on from a Member's ID token. */
export type Claims = Record<string, string>;

/** The two Members of the household, as their ID tokens identify them. */
export const anna: Claims = { sub: '7f3c-anna', email: 'anna@example.com', token_use: 'id' };
export const ben: Claims = { sub: '91ab-ben', email: 'ben@example.com', token_use: 'id' };

interface RequestOptions {
  /** Claims of a validated token; none for a request without one. */
  readonly as?: Claims | undefined;
  /** Sent as JSON, unless it is a string already. */
  readonly body?: unknown;
}

/** An HTTP API (payload v2) event as API Gateway sends it after the JWT authorizer. */
function apiEvent(
  method: string,
  path: string,
  { as: claims, body }: RequestOptions = {},
): APIGatewayProxyEventV2WithJWTAuthorizer {
  return {
    version: '2.0',
    routeKey: `${method} ${path}`,
    rawPath: path,
    rawQueryString: '',
    headers: {
      host: 'example.cloudfront.net',
      ...(body !== undefined && { 'content-type': 'application/json' }),
    },
    ...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) }),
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

/**
 * Sends a request through the API Lambda's handler, as API Gateway would, and
 * returns the response with its body parsed.
 */
export async function request(method: string, path: string, options?: RequestOptions) {
  const response = await handler(apiEvent(method, path, options), context);
  return {
    status: response.statusCode,
    headers: response.headers ?? {},
    body: JSON.parse(response.body ?? 'null') as unknown,
  };
}
