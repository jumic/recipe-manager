import { Logger } from '@aws-lambda-powertools/logger';
import type { Member } from '@recipe-manager/recipe-model';
import type { APIGatewayProxyEventV2WithJWTAuthorizer, Context } from 'aws-lambda';
import { Hono } from 'hono';
import { handle, type LambdaContext, type LambdaEvent } from 'hono/aws-lambda';

const logger = new Logger();

type Env = {
  Bindings: { event: LambdaEvent; lambdaContext: LambdaContext };
  Variables: { member: Member };
};

const app = new Hono<Env>().basePath('/api');

// The HTTP API's JWT authorizer has already validated the token; this only
// reads the Member from it. The web app sends the ID token, which carries the
// e-mail (an access token from Cognito doesn't).
app.use(async (c, next) => {
  const member = memberFromClaims(c.env.event);
  if (!member) {
    logger.warn('request without a Member identity in the token claims');
    return c.json({ message: 'Unauthorized' }, 401);
  }
  c.set('member', member);
  return next();
});

app.get('/me', (c) => c.json(c.get('member')));

function memberFromClaims(event: LambdaEvent): Member | undefined {
  const context = event.requestContext as {
    authorizer?: { jwt?: { claims?: Record<string, unknown> } };
  };
  const { sub, email } = context.authorizer?.jwt?.claims ?? {};
  if (typeof sub !== 'string' || typeof email !== 'string') return undefined;
  return { id: sub, email };
}

const honoHandler = handle(app);

/** Entry point of the API Lambda behind the HTTP API (payload format 2.0). */
export async function handler(event: APIGatewayProxyEventV2WithJWTAuthorizer, context: Context) {
  logger.addContext(context);
  // Hono's own event types differ from @types/aws-lambda only in optional vs. null fields.
  return honoHandler(event as unknown as LambdaEvent, context);
}
