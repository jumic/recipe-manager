import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DeploymentStage } from '../lib/bootstrap-stack.ts';
import { RecipeManagerStack } from '../lib/recipe-manager-stack.ts';

type Resource = { Properties: Record<string, unknown> };

function synth(stage: DeploymentStage): Template {
  // Skips bundling the API and building the web app: these tests are about the template.
  const app = new App({ context: { 'aws:cdk:bundling-stacks': [] } });
  const stack = new RecipeManagerStack(app, `RecipeManager-${stage}`, {
    stage,
    env: { region: 'eu-central-1' },
  });
  return Template.fromStack(stack);
}

describe('RecipeManagerStack', () => {
  let template: Template;
  beforeAll(() => {
    template = synth('dev');
  });

  it('protects every /api/* route with the Cognito JWT authorizer', () => {
    const authorizers = template.findResources('AWS::ApiGatewayV2::Authorizer');
    const [authorizerId] = Object.keys(authorizers);
    template.hasResourceProperties('AWS::ApiGatewayV2::Authorizer', {
      AuthorizerType: 'JWT',
      IdentitySource: ['$request.header.Authorization'],
      JwtConfiguration: {
        Audience: [{ Ref: Match.stringLikeRegexp('^UserPoolWebClient') }],
        Issuer: Match.objectLike({
          'Fn::Join': ['', Match.arrayWith([{ Ref: Match.stringLikeRegexp('^UserPool') }])],
        }),
      },
    });

    const routes = Object.values(template.findResources('AWS::ApiGatewayV2::Route')) as Resource[];
    expect(routes.length).toBeGreaterThan(0);
    for (const route of routes) {
      expect(route.Properties['RouteKey']).toMatch(/^[A-Z]+ \/api\//);
      expect(route.Properties).toMatchObject({
        AuthorizationType: 'JWT',
        AuthorizerId: { Ref: authorizerId },
      });
    }
  });

  it('runs every Lambda of the app on Node 26 and arm64', () => {
    const functions = Object.entries(template.findResources('AWS::Lambda::Function')).filter(
      // CDK's own handler behind BucketDeployment is Python and not ours to choose.
      ([logicalId]) => !logicalId.startsWith('CustomCDKBucketDeployment'),
    ) as [string, Resource][];

    expect(functions.length).toBeGreaterThan(0);
    for (const [, fn] of functions) {
      expect(fn.Properties).toMatchObject({ Runtime: 'nodejs26.x', Architectures: ['arm64'] });
    }
  });

  describe('SPA routing', () => {
    type DistributionConfig = {
      DefaultCacheBehavior: {
        FunctionAssociations?: { EventType: string; FunctionARN: unknown }[];
      };
      CacheBehaviors: { PathPattern: string; FunctionAssociations?: unknown[] }[];
    };
    const distributionConfig = () =>
      (Object.values(template.findResources('AWS::CloudFront::Distribution'))[0] as Resource)
        .Properties['DistributionConfig'] as DistributionConfig;

    function rewrite(uri: string): string {
      const [fn] = Object.values(template.findResources('AWS::CloudFront::Function')) as Resource[];
      const code = fn!.Properties['FunctionCode'] as string;
      type Handler = (event: { request: { uri: string } }) => { uri: string };
      // eslint-disable-next-line @typescript-eslint/no-implied-eval -- runs the function's own code
      const load = new Function(`${code}; return handler;`) as () => Handler;
      const handler = load();
      return handler({ request: { uri } }).uri;
    }

    it.each([
      ['/', '/index.html'],
      ['/recipes/42', '/index.html'],
      ['/recipes/42/cook', '/index.html'],
    ])('serves the app for the client-side route %s', (uri, expected) => {
      expect(rewrite(uri)).toBe(expected);
    });

    it.each(['/main-ABC123.js', '/config.json', '/favicon.ico'])(
      'serves the file %s as it is',
      (uri) => {
        expect(rewrite(uri)).toBe(uri);
      },
    );

    it('rewrites only requests for the app, not for the API', () => {
      const config = distributionConfig();

      expect(config.DefaultCacheBehavior.FunctionAssociations).toEqual([
        expect.objectContaining({ EventType: 'viewer-request' }),
      ]);
      const apiBehavior = config.CacheBehaviors.find((b) => b.PathPattern === '/api/*');
      expect(apiBehavior).toBeDefined();
      expect(apiBehavior!.FunctionAssociations).toBeUndefined();
    });
  });

  it('lets only Members added by hand sign in, with a password and no MFA', () => {
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      AdminCreateUserConfig: { AllowAdminCreateUserOnly: true },
      MfaConfiguration: 'OFF',
      UsernameAttributes: ['email'],
    });
  });

  it('signs the web app in with Authorization Code + PKCE and 30-day refresh tokens', () => {
    template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
      GenerateSecret: false,
      // No SDK sign-in flows: passwords are entered on managed login only.
      ExplicitAuthFlows: ['ALLOW_REFRESH_TOKEN_AUTH'],
      AllowedOAuthFlowsUserPoolClient: true,
      AllowedOAuthFlows: ['code'],
      AllowedOAuthScopes: Match.arrayWith(['openid', 'email']),
      SupportedIdentityProviders: ['COGNITO'],
      CallbackURLs: [
        { 'Fn::Join': ['', ['https://', { 'Fn::GetAtt': [Match.anyValue(), 'DomainName'] }, '/']] },
      ],
      RefreshTokenValidity: 43200,
      TokenValidityUnits: Match.objectLike({ RefreshToken: 'minutes' }),
    });
  });

  it('offers the managed login pages', () => {
    template.hasResourceProperties('AWS::Cognito::UserPoolDomain', { ManagedLoginVersion: 2 });
    template.hasResourceProperties('AWS::Cognito::ManagedLoginBranding', {
      UseCognitoProvidedValues: true,
    });
  });

  it('routes the Recipe endpoints to the API', () => {
    const routes = Object.values(template.findResources('AWS::ApiGatewayV2::Route')) as Resource[];

    expect(routes.map((route) => route.Properties['RouteKey'])).toEqual(
      expect.arrayContaining(['POST /api/recipes', 'GET /api/recipes/{id}']),
    );
  });

  it('keeps the Collection in one on-demand table, one item per Recipe', () => {
    template.resourceCountIs('AWS::DynamoDB::Table', 1);
    template.hasResourceProperties('AWS::DynamoDB::Table', {
      BillingMode: 'PAY_PER_REQUEST',
      KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
      AttributeDefinitions: [{ AttributeName: 'id', AttributeType: 'S' }],
    });
  });

  it('lets the API read and write the Recipes table it is told about', () => {
    const table = { Ref: Match.stringLikeRegexp('^Recipes') };
    template.hasResourceProperties('AWS::Lambda::Function', {
      Environment: {
        Variables: { POWERTOOLS_SERVICE_NAME: 'recipe-manager-api', RECIPES_TABLE: table },
      },
    });
    template.hasResourceProperties('AWS::IAM::Policy', {
      Roles: [{ Ref: Match.stringLikeRegexp('^ApiFunctionServiceRole') }],
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: Match.arrayWith(['dynamodb:GetItem', 'dynamodb:PutItem']),
            Resource: Match.arrayWith([
              { 'Fn::GetAtt': [Match.stringLikeRegexp('^Recipes'), 'Arn'] },
            ]),
          }),
        ]),
      },
    });
  });

  it('keeps the prod Recipes when the stack goes', () => {
    synth('prod').hasResource('AWS::DynamoDB::Table', {
      DeletionPolicy: 'Retain',
      Properties: { DeletionProtectionEnabled: true },
    });
  });

  it('keeps API logs for 14 days', () => {
    const [apiFunction] = Object.values(
      template.findResources('AWS::Lambda::Function', {
        Properties: {
          Environment: { Variables: { POWERTOOLS_SERVICE_NAME: 'recipe-manager-api' } },
        },
      }),
    ) as Resource[];
    const logGroupRef = (apiFunction!.Properties['LoggingConfig'] as { LogGroup: { Ref: string } })
      .LogGroup.Ref;

    expect(template.findResources('AWS::Logs::LogGroup')[logGroupRef]).toMatchObject({
      Properties: { RetentionInDays: 14 },
    });
  });

  it('puts no account ID into the template', () => {
    // Standalone, as in an ARN; asset hashes contain digit runs too.
    expect(JSON.stringify(template.toJSON())).not.toMatch(/(?<![\w-])\d{12}(?![\w-])/);
  });

  it('keeps the prod user pool and its Members when the stack goes', () => {
    synth('prod').hasResource('AWS::Cognito::UserPool', {
      DeletionPolicy: 'Retain',
      Properties: { DeletionProtection: 'ACTIVE' },
    });
  });

  it('deploys the web app with its sign-in config and refreshes CloudFront', () => {
    template.hasResourceProperties('Custom::CDKBucketDeployment', {
      DestinationBucketName: { Ref: Match.stringLikeRegexp('^WebBucket') },
      DistributionId: { Ref: Match.stringLikeRegexp('^Distribution') },
      DistributionPaths: ['/*'],
      Prune: true,
      SourceMarkers: Match.arrayWith([
        Match.objectLike({
          '<<marker:0xbaba:0>>': {
            'Fn::GetAtt': [Match.stringLikeRegexp('^UserPool'), 'ProviderURL'],
          },
          '<<marker:0xbaba:1>>': { Ref: Match.stringLikeRegexp('^UserPoolWebClient') },
        }),
      ]),
    });
  });
});
