import type { Norm } from '../types';
import { taxCorp } from './corp';
import { taxIndiv } from './indiv';
import type { TaxFactory } from './model';

/** calc が使う税の計算方式: 名義（buyer）ごとに別の関数（設計書5章） */
export const defaultTax: TaxFactory = (d: Norm) => (d.buyer === 'corp' ? taxCorp(d) : taxIndiv(d));
