import { dirname, relative, resolve } from 'node:path';
import tseslint from 'typescript-eslint';

const featuresRoot = resolve('src/app/features');

function featureOf(file) {
  const path = relative(featuresRoot, file).split(/[\\/]/);
  return path[0] !== '..' && path.length > 1 ? path[0] : null;
}

const boundaries = {
  rules: {
    'feature-imports': {
      meta: { schema: [] },
      create(context) {
        const current = featureOf(context.filename);
        const check = node => {
          const source = node.source?.value;
          if (typeof source !== 'string') return;
          const alias = /^(?:@features|@views|@\/app\/features)\//.test(source);
          const target = alias
            ? featureOf(resolve(featuresRoot, source.replace(/^(?:@features|@views|@\/app\/features)\//, '')))
            : source.startsWith('.') && featureOf(resolve(dirname(context.filename), source));
          if (target && target !== current) {
            context.report({ node, message: 'Move cross-feature dependencies to shared or data-access.' });
          }
        };
        return { ImportDeclaration: check, ExportNamedDeclaration: check, ExportAllDeclaration: check };
      },
    },
  },
};

export default [
  { ignores: ['dist/**', '.angular/**'] },
  {
    files: ['src/app/{features,data-access,core,shared}/**/*.ts'],
    languageOptions: { parser: tseslint.parser },
    plugins: { boundaries },
    rules: { 'boundaries/feature-imports': 'warn' },
  },
  {
    files: ['src/app/data-access/**/*.ts', 'src/app/features/{category,products}/pages/**/*.ts'],
    rules: { 'boundaries/feature-imports': 'error' },
  },
];
