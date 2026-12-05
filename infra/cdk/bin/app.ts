import { App } from 'aws-cdk-lib';
import { BootstrapStack, type DeploymentStage } from '../lib/bootstrap-stack.ts';
import { RecipeManagerStack } from '../lib/recipe-manager-stack.ts';

const REGION = 'eu-central-1';
// OIDC subject prefix of jumic/recipe-manager (immutable subject, see BootstrapStackProps).
const GITHUB_SUBJECT_PREFIX = 'repo:jumic@15660169/recipe-manager@1476023996';
const MONTHLY_BUDGET_USD = 10;

// Account IDs come from the environment, never from committed files (ADR-0008).
// Without them (e.g. `cdk synth` in CI) the stacks stay account-agnostic; with
// them, the CDK refuses to deploy into an account the credentials don't match.
const accounts: Record<DeploymentStage, string | undefined> = {
  dev: process.env['DEV_ACCOUNT_ID'],
  prod: process.env['PROD_ACCOUNT_ID'],
};
// Set by the setup wizard when the account already had a GitHub OIDC provider
// that this stack doesn't own.
const existingGithubOidcProvider: Record<DeploymentStage, boolean> = {
  dev: process.env['DEV_GITHUB_OIDC_PROVIDER'] === 'existing',
  prod: process.env['PROD_GITHUB_OIDC_PROVIDER'] === 'existing',
};

const app = new App();

for (const stage of ['dev', 'prod'] as const) {
  new BootstrapStack(app, `RecipeManagerBootstrap-${stage}`, {
    stage,
    githubSubjectPrefix: GITHUB_SUBJECT_PREFIX,
    monthlyBudgetUsd: MONTHLY_BUDGET_USD,
    useExistingGithubOidcProvider: existingGithubOidcProvider[stage],
    env: { account: accounts[stage], region: REGION },
  });

  // Deployed by .github/workflows/deploy.yml from an account-agnostic cloud
  // assembly; the deploy role's credentials decide the account.
  new RecipeManagerStack(app, `RecipeManager-${stage}`, {
    stage,
    env: { account: accounts[stage], region: REGION },
  });
}
