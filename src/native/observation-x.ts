import type {InteractionSnapshot, NativeScene} from '../library/contracts.js';
import {isNativeFinancialOrdinal} from '../library/financial-families.js';
import {temporalCoordinate} from './temporal-format.js';

/** Tooltip and screen reader must describe the same X coordinate. */
export function observationX(
  scene: Pick<NativeScene, 'family' | 'labels'>,
  point: Pick<NonNullable<InteractionSnapshot['active']>, 'label' | 'xValue'>,
  format: (value: number) => string,
): string {
  const x = point.xValue;
  if (x === undefined) return '';
  // Ordinal financial ticks count columns, but time observations retain their ISO label.
  const time = Math.abs(x) <= 8.64e15 && (
    scene.labels.some(tick => tick.type === 'time') ||
    (isNativeFinancialOrdinal(scene.family) && point.label === new Date(x).toISOString())
  );
  return temporalCoordinate(x, time ? 'time' : 'linear', format);
}
