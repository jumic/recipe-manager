import { Aws, CfnOutput, CfnParameter, RemovalPolicy, Stack, type StackProps } from 'aws-cdk-lib';
import { CfnBudget } from 'aws-cdk-lib/aws-budgets';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as sns from 'aws-cdk-lib/aws-sns';
import * as subscriptions from 'aws-cdk-lib/aws-sns-subscriptions';
import type { Construct } from 'constructs';

export type DeploymentStage = 'dev' | 'prod';

export interface BootstrapStackProps extends StackProps {
  /** Which account this is; also the GitHub Environment allowed to deploy into it. */
  readonly stage: DeploymentStage;
  /**
   * Start of the OIDC `sub` claim of the repository whose workflows may deploy,
   * e.g. `repo:owner@123/name@456`. With GitHub's immutable subject the owner
   * and repository carry their numeric IDs, so a renamed or re-created
   * repository of the same name can't deploy. Look it up with
   * `gh api repos/OWNER/NAME/actions/oidc/customization/sub` (`sub_claim_prefix`).
   */
  readonly githubSubjectPrefix: string;
  /** Monthly cost budget in USD; an e-mail goes out before it is reached. */
  readonly monthlyBudgetUsd: number;
  /**
   * Trust the account's GitHub OIDC provider instead of creating one. An account
   * can hold only one provider per URL, so this is needed where it already
   * existed before this stack (e.g. created by hand or by another project).
   * @default false
   */
  readonly useExistingGithubOidcProvider?: boolean;
}

const GITHUB_OIDC_HOST = 'token.actions.githubusercontent.com';
const CDK_BOOTSTRAP_QUALIFIER = 'hnb659fds';

/**
 * One-time foundation of an AWS account, deployed from the maintainer's laptop
 * (ADR-0005). The alarm e-mail is a deploy-time parameter so it never ends up
 * in the repository or the synthesised template (ADR-0008).
 */
export class BootstrapStack extends Stack {
  constructor(scope: Construct, id: string, props: BootstrapStackProps) {
    super(scope, id, { terminationProtection: true, ...props });

    const alarmEmail = new CfnParameter(this, 'AlarmEmail', {
      type: 'String',
      description: 'E-mail address that receives budget alerts and alarm notifications',
      allowedPattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$',
      constraintDescription: 'must be an e-mail address',
    }).valueAsString;

    const githubProvider = props.useExistingGithubOidcProvider
      ? iam.OidcProviderNative.fromOidcProviderArn(
          this,
          'GitHubOidcProvider',
          `arn:${Aws.PARTITION}:iam::${Aws.ACCOUNT_ID}:oidc-provider/${GITHUB_OIDC_HOST}`,
        )
      : new iam.OidcProviderNative(this, 'GitHubOidcProvider', {
          url: `https://${GITHUB_OIDC_HOST}`,
          clientIds: ['sts.amazonaws.com'],
          removalPolicy: RemovalPolicy.RETAIN,
        });

    const deployRole = new iam.Role(this, 'GitHubDeployRole', {
      roleName: 'recipe-manager-github-deploy',
      description: `Assumed by GitHub Actions in the ${props.stage} environment to deploy with the CDK`,
      assumedBy: new iam.WebIdentityPrincipal(githubProvider.oidcProviderArn, {
        StringEquals: {
          [`${GITHUB_OIDC_HOST}:aud`]: 'sts.amazonaws.com',
          [`${GITHUB_OIDC_HOST}:sub`]: `${props.githubSubjectPrefix}:environment:${props.stage}`,
        },
      }),
    });
    deployRole.addToPolicy(
      new iam.PolicyStatement({
        sid: 'AssumeCdkBootstrapRoles',
        actions: ['sts:AssumeRole', 'sts:TagSession'],
        resources: [
          `arn:${Aws.PARTITION}:iam::${Aws.ACCOUNT_ID}:role/cdk-${CDK_BOOTSTRAP_QUALIFIER}-*-${Aws.ACCOUNT_ID}-${Aws.REGION}`,
        ],
      }),
    );

    const alarmTopic = new sns.Topic(this, 'AlarmTopic', {
      topicName: 'recipe-manager-alarms',
      enforceSSL: true,
    });
    alarmTopic.addSubscription(new subscriptions.EmailSubscription(alarmEmail));

    const emailSubscriber = [{ subscriptionType: 'EMAIL', address: alarmEmail }];
    new CfnBudget(this, 'MonthlyBudget', {
      budget: {
        budgetName: 'recipe-manager-monthly',
        budgetType: 'COST',
        timeUnit: 'MONTHLY',
        budgetLimit: { amount: props.monthlyBudgetUsd, unit: 'USD' },
      },
      notificationsWithSubscribers: [
        {
          notification: {
            notificationType: 'ACTUAL',
            comparisonOperator: 'GREATER_THAN',
            threshold: 80,
            thresholdType: 'PERCENTAGE',
          },
          subscribers: emailSubscriber,
        },
        {
          notification: {
            notificationType: 'FORECASTED',
            comparisonOperator: 'GREATER_THAN',
            threshold: 100,
            thresholdType: 'PERCENTAGE',
          },
          subscribers: emailSubscriber,
        },
      ],
    });

    new CfnOutput(this, 'DeployRoleArn', { value: deployRole.roleArn });
    new CfnOutput(this, 'AlarmTopicArn', { value: alarmTopic.topicArn });

    if (props.stage === 'prod') {
      // Holds the state of infra/github (ADR-0005).
      const stateBucket = new s3.Bucket(this, 'TerraformStateBucket', {
        bucketName: `recipe-manager-tfstate-${Aws.ACCOUNT_ID}-${Aws.REGION}`,
        versioned: true,
        encryption: s3.BucketEncryption.S3_MANAGED,
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        objectOwnership: s3.ObjectOwnership.BUCKET_OWNER_ENFORCED,
        enforceSSL: true,
        removalPolicy: RemovalPolicy.RETAIN,
      });
      new CfnOutput(this, 'TerraformStateBucketName', { value: stateBucket.bucketName });
    }
  }
}
