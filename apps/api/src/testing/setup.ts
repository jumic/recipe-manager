import { inject } from 'vitest';
import { useAwsEmulator } from './aws-emulator.ts';

// Runs in every test worker before the handler is imported, which reads the
// table name when it loads.
useAwsEmulator();
process.env['RECIPES_TABLE'] = inject('recipesTable');
