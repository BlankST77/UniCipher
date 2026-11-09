import prettierConfig from 'eslint-config-prettier';

export default [
  { ignores: ['node_modules/**', '.vercel/**'] },
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: {
        __dirname: 'readonly',
        Buffer: 'readonly',
        console: 'readonly',
        module: 'readonly',
        process: 'readonly',
        require: 'readonly',
        setTimeout: 'readonly',
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-unreachable': 'error',
      'no-duplicate-case': 'error',
    },
  },
  {
    files: ['src/public/js/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        document: 'readonly',
        window: 'readonly',
        localStorage: 'readonly',
        fetch: 'readonly',
        AbortController: 'readonly',
        ResizeObserver: 'readonly',
      },
    },
  },
  {
    files: ['src/middlewares/jwt.middleware.js'],
    rules: {
      // Preserve the original callback-based jwt.sign call and its unused return value.
      'no-unused-vars': [
        'error',
        { args: 'none', caughtErrors: 'none', varsIgnorePattern: '^token$' },
      ],
    },
  },
  prettierConfig,
];
