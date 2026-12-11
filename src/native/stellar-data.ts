import type {PlanStellarBubble,PlanStellarLayout,PlanStellarSeries,PlanStellarSlice} from '@neural-charts/core/plan';
import type {NativeTilemapColorAxisOptions} from './tilemap-data.js';

export type NativeStellarBubble=PlanStellarBubble;
export type NativeStellarSlice=PlanStellarSlice;
export type NativeStellarSeries=PlanStellarSeries extends infer T
  ? T extends PlanStellarSeries ? Omit<T,'color'>&Readonly<{color?:never}> : never
  : never;

export interface NativeStellarData {
  readonly type:'stellar';
  readonly series:readonly NativeStellarSeries[];
  readonly radialDomain?:readonly [number,number];
  readonly family?:never;
  readonly title?:never;
  readonly description?:never;
  readonly stellarLayout?:never;
  readonly colorAxis?:never;
}

export type NativeStellarLayoutOptions=PlanStellarLayout;
export type NativeStellarColorAxisOptions=NativeTilemapColorAxisOptions;
export interface NativeStellarAxesOptions {
  readonly grid?:boolean;
  readonly x?:never;
  readonly y?:Readonly<{visible?:boolean;referenceLines?:never;title?:never;titleStyle?:never}>;
}
