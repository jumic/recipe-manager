import { randomUUID } from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { Recipe, RecipeInput } from '@recipe-manager/recipe-model';

/**
 * The shared Collection (ADR-0001), stored in one DynamoDB table with one item
 * per Recipe, keyed by its `id`. Recipes carry no owner.
 */
export class Collection {
  private readonly dynamodb: DynamoDBDocumentClient;
  private readonly tableName: string;

  constructor(tableName: string) {
    this.tableName = tableName;
    this.dynamodb = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
      marshallOptions: { removeUndefinedValues: true },
    });
  }

  /** Adds a Recipe as its first version. */
  async add(input: RecipeInput): Promise<Recipe> {
    const now = new Date().toISOString();
    const recipe: Recipe = {
      ...input,
      id: randomUUID(),
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    await this.dynamodb.send(
      new PutCommand({
        TableName: this.tableName,
        Item: recipe,
        ConditionExpression: 'attribute_not_exists(id)',
      }),
    );
    return recipe;
  }

  /** The Recipe with this id, or `undefined` if the Collection has none. */
  async get(id: string): Promise<Recipe | undefined> {
    const { Item } = await this.dynamodb.send(
      new GetCommand({ TableName: this.tableName, Key: { id }, ConsistentRead: true }),
    );
    return Item as Recipe | undefined;
  }
}
