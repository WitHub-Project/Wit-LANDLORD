import { legacyTax } from './legacy';
import type { TaxFactory } from './model';

export type { TaxFactory, TaxModel, TaxYearInput } from './model';
export { legacyTax, legacyTaxRate } from './legacy';

/** calc が使う税の計算方式 */
export const defaultTax: TaxFactory = legacyTax;
