import { App } from 'aws-cdk-lib';
import { RecipeManagerStack } from '../lib/recipe-manager-stack.ts';

const app = new App();

new RecipeManagerStack(app, 'RecipeManager');
