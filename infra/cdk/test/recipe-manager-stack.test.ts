import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { describe, expect, it } from 'vitest';
import { RecipeManagerStack } from '../lib/recipe-manager-stack.ts';

describe('RecipeManagerStack', () => {
  it('synthesises without resources', () => {
    const stack = new RecipeManagerStack(new App(), 'Test');

    const resources = Template.fromStack(stack).toJSON()['Resources'] as object | undefined;

    expect(Object.keys(resources ?? {})).toEqual([]);
  });
});
