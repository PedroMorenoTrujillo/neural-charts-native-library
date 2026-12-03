import type {NativeBar, NativeScene, Observation} from './contracts.js';
import {isNativeFinancialFamily, isNativeFinancialIndicator} from './financial-families.js';
import {validateNativePath} from './path-validation.js';

export interface NativeFinancialPart {
  readonly key: string;
  readonly path?: string;
  readonly bars?: readonly NativeBar[];
  readonly fill?: boolean;
  readonly opacity?: number;
  readonly dash?: 'solid' | 'dashed' | 'dotted';
}

const partKey = /^[a-z][a-z0-9-]{0,63}$/i;
const finiteOrNull = (value: unknown): value is number | null => value === null || Number.isFinite(value);
type Dimensions = Readonly<Pick<NativeScene,'family'|'width'|'height'>>;

export function ownFinancialValue(point:NonNullable<Observation['financial']>, family:NativeScene['family']): NonNullable<Observation['financial']> {
  const {open, high, low, close, volume, components} = point;
  if (!isNativeFinancialFamily(family) || ![open, high, low, close, volume ?? null].every(finiteOrNull)) throw Error('Invalid financial observation');
  if (components !== undefined) {
    if (!isNativeFinancialIndicator(family) || !components || typeof components !== 'object' || Array.isArray(components)) throw Error('Invalid indicator values');
    const values = Object.entries(Object.getOwnPropertyDescriptors(components));
    if (!values.length || values.length > 16 || values.some(([key, info]) => !partKey.test(key) || !finiteOrNull(info.value))) throw Error('Invalid indicator values');
    return {open, high, low, close, ...(volume === undefined ? {} : {volume}), components:Object.fromEntries(values.map(([key, info]) => [key, info.value]))};
  }
  return {open, high, low, close, ...(volume === undefined ? {} : {volume})};
}

export function ownFinancialParts(parts: readonly NativeFinancialPart[], scene: Dimensions): readonly NativeFinancialPart[] {
  if (!isNativeFinancialIndicator(scene.family) || !Array.isArray(parts) || parts.length > 16) throw Error('Invalid financial parts');
  const keys = new Set<string>();
  return parts.map(part => {
    const {key, path, bars, fill, opacity, dash} = part;
    if (typeof key !== 'string' || !partKey.test(key) || keys.has(key) || path !== undefined && (typeof path !== 'string' || path.length > 1000000)
      || fill !== undefined && typeof fill !== 'boolean' || opacity !== undefined && (!Number.isFinite(opacity) || opacity < 0 || opacity > 1)
      || dash !== undefined && !['solid', 'dashed', 'dotted'].includes(dash)) throw Error('Invalid financial part');
    keys.add(key);
    if (path) validateNativePath(path, scene.width, scene.height);
    if (bars !== undefined && (!Array.isArray(bars) || bars.length > 10000)) throw Error('Invalid financial bars');
    const projection = bars?.map((bar: NativeBar) => {
      const {x, y, width, height} = bar;
      if (![x, y, width, height].every(Number.isFinite) || x < 0 || y < 0 || width < 0 || height < 0
        || x + width > scene.width + 1e-8 || y + height > scene.height + 1e-8) throw Error('Invalid financial bar');
      return {x, y, width, height};
    });
    return {key, ...(path === undefined ? {} : {path}), ...(projection === undefined ? {} : {bars:projection}),
      ...(fill === undefined ? {} : {fill}), ...(opacity === undefined ? {} : {opacity}), ...(dash === undefined ? {} : {dash})};
  });
}

export function financialPartsSvg(parts: readonly NativeFinancialPart[], color: string, strokeWidth: number): string {
  return parts.map(part => {
    const dashed = part.dash === 'dashed' ? ' stroke-dasharray="4 3"' : part.dash === 'dotted' ? ' stroke-dasharray="1 3"' : '';
    const opacity = part.opacity === undefined ? '' : ` opacity="${part.opacity}"`;
    const path = part.path ? `<path d="${part.path}" fill="${part.fill ? color : 'none'}" stroke="${part.fill ? 'none' : color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dashed}${opacity}/>` : '';
    const bars = part.bars?.map(({x,y,width,height}) => `M${x} ${y}h${width}v${height}h${-width}Z`).join('');
    return path + (bars ? `<path d="${bars}" fill="${color}"${opacity}/>` : '');
  }).join('');
}
