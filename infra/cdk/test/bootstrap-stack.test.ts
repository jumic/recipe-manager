import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { describe, expect, it } from 'vitest';
import { BootstrapStack, type DeploymentStage } from '../lib/bootstrap-stack.ts';

function synth(stage: DeploymentStage, useExistingGithubOidcProvider = false): Template {
  const stack = new BootstrapStack(new App(), `Bootstrap-${stage}`, {
    stage,
    githubSubjectPrefix: 'repo:jumic@15660169/recipe-manager@1476023996',
    monthlyBudgetUsd: 10,
    useExistingGithubOidcProvider,
    env: { region: 'eu-central-1' },
  });
  return Template.fromStack(stack);
}

describe('BootstrapStack', () => {
  it.each<DeploymentStage>(['dev', 'prod'])(
    'lets only the %s GitHub Environment assume the deploy role',
    (stage) => {
      synth(stage).hasResourceProperties('AWS::IAM::Role', {
        RoleName: 'recipe-manager-github-deploy',
        AssumeRolePolicyDocument: {
          Statement: [
            {
              Action: 'sts:AssumeRoleWithWebIdentity',
              Effect: 'Allow',
              Principal: { Federated: Match.anyValue() },
              Condition: {
                StringEquals: {
                  'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
                  'token.actions.githubusercontent.com:sub': `repo:jumic@15660169/recipe-manager@1476023996:environment:${stage}`,
                },
              },
            },
          ],
        },
      });
    },
  );

  it('registers GitHub as OIDC identity provider', () => {
    synth('dev').hasResourceProperties('AWS::IAM::OIDCProvider', {
      Url: 'https://token.actions.githubusercontent.com',
      ClientIdList: ['sts.amazonaws.com'],
    });
  });

  it("trusts the account's existing GitHub OIDC provider instead of creating one", () => {
    const template = synth('dev', true);

    template.resourceCountIs('AWS::IAM::OIDCProvider', 0);
    template.hasResourceProperties('AWS::IAM::Role', {
      AssumeRolePolicyDocument: {
        Statement: [
          Match.objectLike({
            Principal: {
              Federated: {
                'Fn::Join': [
                  '',
                  [
                    'arn:',
                    { Ref: 'AWS::Partition' },
                    ':iam::',
                    { Ref: 'AWS::AccountId' },
                    ':oidc-provider/token.actions.githubusercontent.com',
                  ],
                ],
              },
            },
          }),
        ],
      },
    });
  });

  it('allows the deploy role only to assume the CDK bootstrap roles', () => {
    const policies = synth('dev').findResources('AWS::IAM::Policy');
    const statements = Object.values(policies).flatMap(
      (policy) =>
        (policy as { Properties: { PolicyDocument: { Statement: unknown[] } } }).Properties
          .PolicyDocument.Statement,
    );

    expect(statements).toEqual([
      {
        Sid: 'AssumeCdkBootstrapRoles',
        Effect: 'Allow',
        Action: ['sts:AssumeRole', 'sts:TagSession'],
        Resource: {
          'Fn::Join': [
            '',
            [
              'arn:',
              { Ref: 'AWS::Partition' },
              ':iam::',
              { Ref: 'AWS::AccountId' },
              ':role/cdk-hnb659fds-*-',
              { Ref: 'AWS::AccountId' },
              '-',
              { Ref: 'AWS::Region' },
            ],
          ],
        },
      },
    ]);
  });

  it('sends budget alerts and alarms to the e-mail given at deploy time', () => {
    const template = synth('dev');

    template.hasParameter('AlarmEmail', { Type: 'String' });
    template.hasResourceProperties('AWS::SNS::Subscription', {
      Protocol: 'email',
      Endpoint: { Ref: 'AlarmEmail' },
      TopicArn: { Ref: Match.stringLikeRegexp('^AlarmTopic') },
    });
    template.hasResourceProperties('AWS::SNS::Topic', { TopicName: 'recipe-manager-alarms' });
    template.hasResourceProperties('AWS::Budgets::Budget', {
      Budget: {
        BudgetType: 'COST',
        TimeUnit: 'MONTHLY',
        BudgetLimit: { Amount: 10, Unit: 'USD' },
      },
      NotificationsWithSubscribers: Match.arrayWith([
        Match.objectLike({
          Subscribers: [{ SubscriptionType: 'EMAIL', Address: { Ref: 'AlarmEmail' } }],
        }),
      ]),
    });
  });

  it('has no Terraform state bucket in dev', () => {
    synth('dev').resourceCountIs('AWS::S3::Bucket', 0);
  });

  it('keeps the Terraform state in prod in a private, versioned, encrypted bucket', () => {
    const template = synth('prod');

    template.resourceCountIs('AWS::S3::Bucket', 1);
    template.hasResource('AWS::S3::Bucket', {
      DeletionPolicy: 'Retain',
      Properties: {
        VersioningConfiguration: { Status: 'Enabled' },
        BucketEncryption: {
          ServerSideEncryptionConfiguration: [
            { ServerSideEncryptionByDefault: { SSEAlgorithm: 'AES256' } },
          ],
        },
        PublicAccessBlockConfiguration: {
          BlockPublicAcls: true,
          BlockPublicPolicy: true,
          IgnorePublicAcls: true,
          RestrictPublicBuckets: true,
        },
      },
    });
    template.hasOutput('TerraformStateBucketName', {});
  });

  it('puts no account ID or e-mail address into the template', () => {
    const json = JSON.stringify(synth('prod').toJSON());

    expect(json).not.toMatch(/\d{12}/);
    expect(json).not.toMatch(/[^@\s"]+@[^@\s"]+\.[a-z]{2,}/i);
  });
});
