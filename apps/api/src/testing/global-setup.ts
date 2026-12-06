import { randomUUID } from 'node:crypto';
import {
  CreateTableCommand,
  DeleteTableCommand,
  DynamoDBClient,
  waitUntilTableExists,
} from '@aws-sdk/client-dynamodb';
import type { TestProject } from 'vitest/node';
import { useAwsEmulator } from './aws-emulator.ts';

declare module 'vitest' {
  export interface ProvidedContext {
    recipesTable: string;
  }
}

/**
 * Creates an empty Recipes table in the AWS Emulator for this test run, with
 * the key schema of the deployed one (infra/cdk/lib/recipe-manager-stack.ts).
 */
export default async function setup(project: TestProject) {
  useAwsEmulator();
  const dynamodb = new DynamoDBClient({});
  const tableName = `recipes-${randomUUID()}`;
  await dynamodb.send(
    new CreateTableCommand({
      TableName: tableName,
      KeySchema: [{ AttributeName: 'id', KeyType: 'HASH' }],
      AttributeDefinitions: [{ AttributeName: 'id', AttributeType: 'S' }],
      BillingMode: 'PAY_PER_REQUEST',
    }),
  );
  await waitUntilTableExists({ client: dynamodb, maxWaitTime: 30 }, { TableName: tableName });
  project.provide('recipesTable', tableName);

  return async () => {
    await dynamodb.send(new DeleteTableCommand({ TableName: tableName }));
    dynamodb.destroy();
  };
}
