import type {PlanFinancialFamily} from '@neural-charts/core/financial';

const indicators = [
  'abands', 'ad', 'ao', 'apo', 'aroon', 'aroonoscillator', 'atr',
  'bb', 'cci', 'chaikin', 'cmf', 'cmo', 'dema', 'disparityindex',
  'dmi', 'dpo', 'ema', 'ikh', 'keltnerchannels', 'klinger', 'linearregression',
  'linearregressionangle', 'linearregressionintercept', 'linearregressionslope', 'macd', 'mfi', 'momentum', 'natr',
  'obv', 'pc', 'pivotpoints', 'ppo', 'priceenvelopes', 'psar', 'roc',
  'rsi', 'slowstochastic', 'sma', 'stochastic', 'supertrend', 'tema', 'trendline',
  'trix', 'vwap', 'williamsr', 'wma', 'zigzag',
] as const satisfies readonly PlanFinancialFamily[];

export type NativeFinancialIndicator = typeof indicators[number];
const prices = ['candlestick', 'ohlc', 'hlc', 'heikinashi', 'hollowcandlestick', 'flags', 'renko', 'pointandfigure'] as const satisfies readonly PlanFinancialFamily[];
export type NativeFinancialPrice = typeof prices[number];
export type NativeFinancialFamily = NativeFinancialPrice | NativeFinancialIndicator | 'vbp';
export const nativeFinancialFamilies = [...prices, ...indicators, 'vbp'] as const;
const indicatorFamilies: ReadonlySet<string> = new Set(indicators);
const financialFamilies: ReadonlySet<string> = new Set(nativeFinancialFamilies);

export function isNativeFinancialIndicator(family: unknown): family is NativeFinancialIndicator {
  return typeof family === 'string' && indicatorFamilies.has(family);
}

export function isNativeFinancialFamily(family: unknown): family is NativeFinancialFamily {
  return typeof family === 'string' && financialFamilies.has(family);
}

export function isNativeFinancialOrdinal(family: unknown): family is 'renko' | 'pointandfigure' {
  return family === 'renko' || family === 'pointandfigure';
}

export function usesDerivedCandles(family: unknown): family is 'heikinashi' | 'hollowcandlestick' | 'renko' {
  return family === 'heikinashi' || family === 'hollowcandlestick' || family === 'renko';
}
