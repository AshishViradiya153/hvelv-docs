import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';

// Layer boundaries: lib/ is the
// foundation, components/ sits above it, app/ is the composition root.
// Upward imports fail lint instead of relying on review.
const eslintConfig = defineConfig([
  ...nextVitals,
  globalIgnores([
    '**/.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    '.source/**',
    '.openapi-generated-check/**',
  ]),
  {
    files: ['lib/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@/app/**',
                '@/components/**',
                '../app/**',
                '../components/**',
                '../../app/**',
                '../../components/**',
              ],
              message:
                'lib/ is the foundation layer: import only other lib/ modules and packages. Move the shared code into lib/ instead.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@/app/**', '../app/**', '../../app/**'],
              message:
                'components/ must not import from app/ (the composition root). Pass it via props or move it to lib/.',
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
