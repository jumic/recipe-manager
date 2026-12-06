import { execFileSync } from 'node:child_process';
import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  AssetHashType,
  Aws,
  CfnOutput,
  DockerImage,
  Duration,
  Fn,
  RemovalPolicy,
  Stack,
  type StackProps,
} from 'aws-cdk-lib';
import * as apigw from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpJwtAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as s3deploy from 'aws-cdk-lib/aws-s3-deployment';
import type { Construct } from 'constructs';
import type { DeploymentStage } from './bootstrap-stack.ts';

export interface RecipeManagerStackProps extends StackProps {
  /** Which account this instance runs in. */
  readonly stage: DeploymentStage;
}

const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));

// A path whose last segment has no file extension is a client-side route.
// Only on the default behavior: /api/* responses, 404s included, pass untouched.
const SPA_ROUTING_CODE = `function handler(event) {
  var request = event.request;
  if (!/\\.[^/]*$/.test(request.uri)) {
    request.uri = '/index.html';
  }
  return request;
}`;

/**
 * The application, one instance per account: the Angular app and the HTTP API
 * behind one CloudFront distribution, with Members signing in through Cognito.
 */
export class RecipeManagerStack extends Stack {
  constructor(scope: Construct, id: string, props: RecipeManagerStackProps) {
    super(scope, id, props);

    const webBucket = new s3.Bucket(this, 'WebBucket', {
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
      enforceSSL: true,
      // Holds only the build output, which every deploy writes again.
      removalPolicy: RemovalPolicy.DESTROY,
    });

    // The shared Collection (ADR-0001): one item per Recipe.
    const recipesTable = new dynamodb.Table(this, 'Recipes', {
      partitionKey: { name: 'id', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      deletionProtection: props.stage === 'prod',
      removalPolicy: props.stage === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });

    const apiFunction = new nodejs.NodejsFunction(this, 'ApiFunction', {
      entry: `${repoRoot}apps/api/src/handler.ts`,
      projectRoot: repoRoot,
      depsLockFilePath: `${repoRoot}pnpm-lock.yaml`,
      runtime: lambda.Runtime.NODEJS_26_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 512,
      timeout: Duration.seconds(10),
      environment: {
        POWERTOOLS_SERVICE_NAME: 'recipe-manager-api',
        RECIPES_TABLE: recipesTable.tableName,
      },
      logGroup: new logs.LogGroup(this, 'ApiLogs', {
        retention: logs.RetentionDays.TWO_WEEKS,
        removalPolicy: RemovalPolicy.DESTROY,
      }),
      bundling: { format: nodejs.OutputFormat.ESM, minify: true, sourceMap: true },
    });

    recipesTable.grantReadWriteData(apiFunction);

    const api = new apigw.HttpApi(this, 'Api', {
      description: 'Recipe Manager API, reached through CloudFront under /api/*',
    });

    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      comment: `Recipe Manager (${props.stage})`,
      defaultRootObject: 'index.html',
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      defaultBehavior: {
        origin: origins.S3BucketOrigin.withOriginAccessControl(webBucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        functionAssociations: [
          {
            eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
            function: new cloudfront.Function(this, 'SpaRouting', {
              comment: 'Serves index.html for client-side routes of the Angular app',
              runtime: cloudfront.FunctionRuntime.JS_2_0,
              code: cloudfront.FunctionCode.fromInline(SPA_ROUTING_CODE),
            }),
          },
        ],
      },
      additionalBehaviors: {
        '/api/*': {
          // The API's own domain, `<id>.execute-api.<region>.amazonaws.com`.
          origin: new origins.HttpOrigin(Fn.select(2, Fn.split('/', api.apiEndpoint))),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.HTTPS_ONLY,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          // Forwards the Authorization header, which the JWT authorizer needs.
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
        },
      },
    });
    const appUrl = `https://${distribution.distributionDomainName}`;

    const userPool = new cognito.UserPool(this, 'UserPool', {
      // Members are added by hand (scripts/setup-wizard.sh members).
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      autoVerify: { email: true },
      mfa: cognito.Mfa.OFF,
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      featurePlan: cognito.FeaturePlan.ESSENTIALS,
      deletionProtection: props.stage === 'prod',
      removalPolicy: props.stage === 'prod' ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });

    const webClient = userPool.addClient('WebClient', {
      // A public client: the SPA signs in with Authorization Code + PKCE.
      generateSecret: false,
      // Members sign in on managed login only; the SPA just refreshes tokens.
      // An empty object would leave Cognito's defaults (SRP, custom auth) on.
      authFlows: { userSrp: false },
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL],
        callbackUrls: [`${appUrl}/`],
        logoutUrls: [`${appUrl}/`],
      },
      supportedIdentityProviders: [cognito.UserPoolClientIdentityProvider.COGNITO],
      refreshTokenValidity: Duration.days(30),
      preventUserExistenceErrors: true,
    });

    // Cognito domain prefixes are global per region, so the prefix ends in the
    // first block of the stack's UUID: unique, stable, and not the account ID.
    const stackUuid = Fn.select(2, Fn.split('/', Aws.STACK_ID));
    const loginDomain = userPool.addDomain('LoginDomain', {
      cognitoDomain: {
        domainPrefix: `recipe-manager-${props.stage}-${Fn.select(0, Fn.split('-', stackUuid))}`,
      },
      managedLoginVersion: cognito.ManagedLoginVersion.NEWER_MANAGED_LOGIN,
    });
    new cognito.CfnManagedLoginBranding(this, 'LoginBranding', {
      userPoolId: userPool.userPoolId,
      clientId: webClient.userPoolClientId,
      useCognitoProvidedValues: true,
    });

    const apiIntegration = new HttpLambdaIntegration('ApiIntegration', apiFunction);
    const memberAuthorizer = new HttpJwtAuthorizer(
      'MemberAuthorizer',
      `https://cognito-idp.${Aws.REGION}.${Aws.URL_SUFFIX}/${userPool.userPoolId}`,
      { jwtAudience: [webClient.userPoolClientId] },
    );
    const apiRoutes: [string, apigw.HttpMethod][] = [
      ['/api/me', apigw.HttpMethod.GET],
      ['/api/recipes', apigw.HttpMethod.POST],
      ['/api/recipes/{id}', apigw.HttpMethod.GET],
    ];
    for (const [path, method] of apiRoutes) {
      api.addRoutes({
        path,
        methods: [method],
        integration: apiIntegration,
        authorizer: memberAuthorizer,
      });
    }

    new s3deploy.BucketDeployment(this, 'WebDeployment', {
      destinationBucket: webBucket,
      sources: [
        webAppBuild(),
        // Read by the web app at start-up (apps/web/src/app/auth/auth.config.ts).
        s3deploy.Source.jsonData('config.json', {
          authority: userPool.userPoolProviderUrl,
          clientId: webClient.userPoolClientId,
          loginDomainUrl: loginDomain.baseUrl(),
        }),
      ],
      // Browsers revalidate every file; unchanged ones come back as a cheap 304.
      cacheControl: [s3deploy.CacheControl.noCache()],
      distribution,
      distributionPaths: ['/*'],
      memoryLimit: 512,
      logGroup: new logs.LogGroup(this, 'WebDeploymentLogs', {
        retention: logs.RetentionDays.TWO_WEEKS,
        removalPolicy: RemovalPolicy.DESTROY,
      }),
    });

    new CfnOutput(this, 'AppUrl', { value: appUrl });
    new CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId });
  }
}

/**
 * The Angular production build as a deployment source. The CDK runs the build
 * whenever it bundles this stack's assets: on `cdk synth`, and on `cdk deploy`
 * unless other stacks are deployed `--exclusively`. Tests skip bundling.
 */
function webAppBuild(): s3deploy.ISource {
  return s3deploy.Source.asset(`${repoRoot}apps/web`, {
    assetHashType: AssetHashType.OUTPUT,
    bundling: {
      // Required by the API, never pulled: the local build below always runs.
      image: DockerImage.fromRegistry('public.ecr.aws/docker/library/node:26'),
      local: {
        tryBundle(outputDir) {
          // Build output goes to stderr, so it can't mix with a template on stdout.
          execFileSync('pnpm', ['--filter', '@recipe-manager/web', 'build'], {
            cwd: repoRoot,
            stdio: ['ignore', process.stderr, process.stderr],
          });
          cpSync(`${repoRoot}apps/web/dist/web/browser`, outputDir, { recursive: true });
          return true;
        },
      },
    },
  });
}
