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
export type NativeFinancialFamily = 'candlestick' | 'ohlc' | NativeFinancialIndicator;
export const nativeFinancialFamilies = ['candlestick', 'ohlc', ...indicators] as const;
const indicatorFamilies: ReadonlySet<string> = new Set(indicators);

export function isNativeFinancialIndicator(family: unknown): family is NativeFinancialIndicator {
  return typeof family === 'string' && indicatorFamilies.has(family);
}

export function isNativeFinancialFamily(family: unknown): family is NativeFinancialFamily {
  return family === 'candlestick' || family === 'ohlc' || isNativeFinancialIndicator(family);
}
