// 不変条件（計画 1.3）を lint で守る: HTML 文字列の解釈・eval・Math.random の禁止、通信は決まった場所だけ
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import globals from 'globals';

const htmlSinks = ['innerHTML', 'outerHTML'].map((property) => ({
  property,
  message: '文字列を HTML として解釈させない（INV-4）。DOM の要素や textContent を使う',
}));

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.wrangler/**',
      'reference/**',
      'docs/**',
      'packages/core/test/golden/**',
      'test-results/**',
      'playwright-report/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-restricted-properties': [
        'error',
        ...htmlSinks,
        { property: 'insertAdjacentHTML', message: 'INV-4' },
        { object: 'document', property: 'write', message: 'INV-4' },
        {
          object: 'Math',
          property: 'random',
          message: '予測できる乱数は使わない。crypto.getRandomValues / randomUUID を使う',
        },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'INV-4' },
        { selector: "MemberExpression[property.name='createContextualFragment']", message: 'INV-4' },
      ],
    },
  },
  {
    files: ['**/*.tsx'],
    plugins: { 'jsx-a11y': jsxA11y },
    rules: { ...jsxA11y.configs.recommended.rules },
  },
  {
    // 通信を書いてよいのは apps/web/src/net と apps/worker だけ（計画 3.3）
    files: ['apps/web/src/**', 'packages/**'],
    ignores: ['apps/web/src/net/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: '通信は apps/web/src/net の中だけ（INV-1・INV-3）' },
        { name: 'XMLHttpRequest', message: 'INV-1' },
        { name: 'WebSocket', message: 'INV-1' },
        { name: 'EventSource', message: 'INV-1' },
      ],
    },
  },
  {
    files: ['apps/web/src/**'],
    ignores: ['apps/web/src/net/**'],
    rules: {
      'no-restricted-properties': [
        'error',
        ...htmlSinks,
        { object: 'navigator', property: 'sendBeacon', message: '通信は apps/web/src/net の中だけ' },
        { object: 'Math', property: 'random', message: 'crypto を使う' },
      ],
    },
  },
  {
    // 判断エンジンは時刻・乱数に頼らない（INV-2）
    files: ['packages/core/src/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'Date', message: '時刻は入力（startYear など）で受け取る（INV-2）' },
        { name: 'fetch', message: 'INV-1' },
        { name: 'localStorage', message: 'core は保存しない' },
        { name: 'document', message: 'core は DOM に依存しない' },
        { name: 'window', message: 'core は DOM に依存しない' },
      ],
    },
  },
);
