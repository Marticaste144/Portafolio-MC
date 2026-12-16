import { createContext, useContext } from 'react';
import type { Currency } from './types';
export interface Exchange {
    currency: Currency;
    setCurrency: (v: Currency) => void;
    rate: number;
    updated: string;
    state: 'ready' | 'loading' | 'error' | 'stale';
    refresh: () => void;
    format: (v: number, c?: Currency) => string;
    convert: (v: number, c?: Currency) => number;
}
export const ExchangeContext = createContext<Exchange | null>(null);
export function useExchange() { const value = useContext(ExchangeContext); if (!value)
    throw Error('ExchangeProvider requerido'); return value; }
