import { expect } from 'vitest';

/** 期待値のキーだけを、数値は相対誤差 1e-9 で比べる（実際の値に増えたキーは無視する） */
export function expectClose(actual: unknown, expected: unknown, path = '$'): void {
  if (typeof expected === 'string' && expected.startsWith('__')) {
    expect(String(actual), path).toBe(expected.slice(2));
    return;
  }
  if (typeof expected === 'number') {
    expect(typeof actual, `${path} type`).toBe('number');
    const a = actual as number;
    const tol = 1e-9 * Math.max(1, Math.abs(expected));
    if (!(Math.abs(a - expected) <= tol)) expect(a, path).toBe(expected);
    return;
  }
  if (expected === null || typeof expected !== 'object') {
    expect(actual, path).toEqual(expected);
    return;
  }
  if (Array.isArray(expected)) {
    expect(Array.isArray(actual), `${path} is array`).toBe(true);
    const a = actual as unknown[];
    expect(a.length, `${path}.length`).toBe(expected.length);
    expected.forEach((e, i) => expectClose(a[i], e, `${path}[${i}]`));
    return;
  }
  expect(actual !== null && typeof actual === 'object', `${path} is object`).toBe(true);
  for (const [k, e] of Object.entries(expected))
    expectClose((actual as Record<string, unknown>)[k], e, `${path}.${k}`);
}
