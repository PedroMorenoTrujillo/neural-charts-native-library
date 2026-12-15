# Neural Charts Native

[English](#get-started) · [Español](#español)

Native charts for Angular Native apps on iOS and Android. The beta provides typed chart data and options, touch selection, tooltips, legends and accessible navigation. The shared Neural Charts Core calculates scales and geometry. Neural Charts Native renders them and handles interaction on the device.

**[Open the documentation and interactive demos](https://charts-native.neuralui.org/)**

## Chart variants

The [interactive catalog](https://charts-native.neuralui.org/docs/catalog) includes horizontal value axes, per-series strokes and markers, rotated column labels, patterned and gradient pie slices, fixed or layered networks, volume-scaled candles, and event symbols. Open a demo and expand its code section for the current data and options.

For mixed charts, declare independent scales in `data.axes.additionalY` and give each series its scale ID. The meteogram uses wind barbs on a separate scale. Use `editNativeNetworkNode` to pin or release a network node and `transferNativePackedBubble` to move a point between series while retaining its ID and original measurement.

### 3D charts

For supported chart types, set `options.space` to project the same source data in three dimensions. Choose a volume for supported columns, areas, sectors, funnels or point charts, a surface or wireframe for contours, or a matrix for heatmaps. Set `space.camera` for the viewing angle. Touch selection and the optional Previous/Next buttons read the original values.

See the [3D guide and interactive demos](https://charts-native.neuralui.org/docs/interaction?section=spatial-charts) for supported modes and examples suitable for smaller screens.

## Get started

Start with Angular 22.2 or later in the 22.x series, Angular Native 0.33.x or 0.34.x, Expo SDK 58 (58.0.16 or later within 58.0.x, or 58.1.x), React Native 0.88.x and `react-native-svg` 15.15.4 (mobile) or 15.16.0 (prebuilt desktop host). Keep your Angular Native packages on the same release. This host can also install Neural Native 0.1.0-beta.24. For Angular Native 0.32.x, use Charts Native 0.1.0-beta.17. For Angular Native 0.31.x, use Charts Native 0.1.0-beta.16. For Angular Native 0.30.x, use Charts Native 0.1.0-beta.15. For Angular Native 0.29.x, use Charts Native 0.1.0-beta.14. For Angular Native 0.27.0, use Charts Native 0.1.0-beta.13. Expo Go for SDK 58 ships with SVG 15.16.0, so build your app with SVG 15.15.4. Use the Angular Native Metro preset and a `GestureRoot`. Follow the [installation guide](https://charts-native.neuralui.org/docs/installation).

Install the beta in your app:

```sh
npm install @neural-charts/native@beta
```

Core is installed as a pinned dependency. The chart package declares Angular, Angular Native and the Expo/React Native modules it uses as peers.

If an iOS build of `NgNativeExpo` fails with `Unable to resolve module dependency: ExpoModulesCore`, Expo SDK 58 supports building its modules from source. Install `expo-build-properties` with `npx expo install expo-build-properties` and set `ios.usePrecompiledModules` to `false` in that plugin's options. Regenerate the iOS project and rebuild. [Expo SDK 58 BuildProperties](https://docs.expo.dev/versions/v58.0.0/sdk/build-properties/)

In your screen's TypeScript file, import `NativeDataChart`, register it in the component's `imports` and bind the chart's data and options. This example receives the line data from its parent.

```ts
import {Component, input} from '@angular/core';
import {NativeDataChart, type NativeChartOptions, type NativeLineData}
  from '@neural-charts/native';

@Component({
  selector: 'app-example-chart',
  imports: [NativeDataChart],
  template: '<neu-c-chart [data]="data()" [options]="options" />',
})
export class ExampleChart {
  readonly data = input.required<NativeLineData>();
  readonly options = {
    axes: {grid: true, x: {title: 'Day'}, y: {title: 'Visits'}},
    legend: {visible: true, position: 'bottom'},
    tooltip: {content: 'shared'},
  } as const satisfies NativeChartOptions<'line'>;
}
```

[Open the line demo](https://charts-native.neuralui.org/charts/line/basic) for runnable data and code. The code accordion follows the selected example and its configuration.

## API

| Entry point | Use |
| --- | --- |
| `@neural-charts/native` | Components and types for data, options and events. Start with `NativeDataChart` and `<neu-c-chart>`. |
| `@neural-charts/native/plan` | Plan a native scene from typed source data. |
| `@neural-charts/native/interaction` | Work with projected scenes and the renderer-independent selection session. |

Use `<neu-c-panels>` for coordinated charts and `<neu-c-drilldown>` for navigation through related datasets. Listen to `interactionChange` for selection updates and `planningError` for invalid data or options.

[Component API](https://charts-native.neuralui.org/docs/api) · [Chart catalog](https://charts-native.neuralui.org/docs/catalog) · [Accessibility](https://charts-native.neuralui.org/docs/accessibility)

The web demos render the chart with browser input. Haptic feedback is available in the installed native app.

### Plot candlesticks or OHLC prices

Use the same price series with `type: 'candlestick'` for candle bodies and wicks or `type: 'ohlc'` for opening and closing ticks. Points use a numeric coordinate or a UTC timestamp. A touch reveals the original prices and volume when supplied.

```ts
import type { NativeCandlestickData, NativeChartOptions } from '@neural-charts/native';

const prices = {
  type: 'candlestick',
  axes: { x: { type: 'time' }, y: { type: 'linear' } },
  series: [{
    id: 'price', name: 'Session prices', data: [
      { id: 'mon', x: Date.UTC(2026, 10, 30), open: 100, high: 108, low: 98, close: 105, volume: 4200 },
      { id: 'tue', x: Date.UTC(2026, 11, 1), open: 105, high: 106, low: 99, close: 102, volume: 3900 },
    ],
  }],
} as const satisfies NativeCandlestickData;

const priceOptions = {
  title: 'Session prices', viewport: { axes: 'x' },
} as const satisfies NativeChartOptions<'candlestick'>;
```

Bind `prices` and `priceOptions` to `<neu-c-chart>`. Core calculates the price geometry and Native provides the selection and zoom controls.

### Calculate financial indicators

Financial indicators use the same source price series as candlesticks. Use `NativeFinancialIndicatorData<'macd'>` to define a MACD chart. Its `parameters` can set the short, long and signal periods. The shared Core calculates the indicator values, including warm-up periods, and Native paints the lines or bars.

```ts
import type { NativeFinancialIndicatorData } from '@neural-charts/native';

const macd = {
  ...prices,
  type: 'macd',
  parameters: { shortPeriod: 8, longPeriod: 20, signalPeriod: 4 },
} satisfies NativeFinancialIndicatorData<'macd'>;
```

Supply enough OHLC samples for the longest period. Indicators that use traded volume, including VWAP, also need `volume`. Tooltips show the calculated reading and the source prices.

Use `NativeFinancialPriceData<'flags'>` to mark events. A source point can specify a short `title` and longer `text`. The available badges stay within the plot and crowded events remain selectable as dots. Heikin Ashi, hollow candlesticks, HLC, Renko and Point & Figure share the same source price shape.

Use `type: 'vbp'` and `parameters: { period: 12 }` for twelve Volume by Price bins. The numeric volume axis uses `viewport: { axes: 'y' }` even though the bars run horizontally.

### Display a Gantt schedule

Bind a `NativeGanttData` object to the chart and use `NativeChartOptions<'gantt'>` for the layout.

```ts
import type { NativeChartOptions, NativeGanttData } from '@neural-charts/native';

const schedule = {
  type: 'gantt',
  axes: { x: { type: 'time' } },
  tasks: [
    { id: 'draft', label: 'Draft', start: Date.UTC(2026, 11, 1),
      end: Date.UTC(2026, 11, 4), completed: 0.5 },
    { id: 'review', label: 'Review', milestone: true, start: Date.UTC(2026, 11, 5),
      dependencies: ['draft'] },
  ],
} satisfies NativeGanttData;

const scheduleOptions = {
  title: 'Release schedule',
  layout: { rowHeight: 28 },
  viewport: { axes: 'x' },
} satisfies NativeChartOptions<'gantt'>;
```

Tasks support milestones, progress, summary rows and dependencies. Use `layout.firstRow` to page through a schedule in a fixed-height chart. An app can change a schedule by updating its data. The schedule uses a horizontal time or numeric axis by default. Set `layout.orientation: 'vertical'` to display task columns with time down the screen.

### Select a historical range

Add `NativeChartNavigator` to the screen's imports and connect it to a numeric or time line chart with an X viewport:

```ts
import {Component, input} from '@angular/core';
import {NativeChartNavigator, NativeDataChart, type NativeChartOptions, type NativeLineData}
  from '@neural-charts/native';

@Component({
  selector: 'energy-history',
  imports: [NativeDataChart, NativeChartNavigator],
  template: `
    <neu-c-chart #chart [data]="history()" [options]="options" />
    <neu-c-navigator [chart]="chart" />
  `,
})
export class EnergyHistory {
  readonly history = input.required<NativeLineData>();
  protected readonly options = {viewport: {axes: 'x'}} satisfies NativeChartOptions<'line'>;
}
```

The two handles preview the range as you drag. The chart plans the new range when you release. The labelled buttons adjust either endpoint without dragging. The reset restores the full X range and preserves any Y zoom. Pinching or using the chart's zoom controls updates the navigator through the same viewport state.

The overview represents the first visible series by default. Set `seriesId` to choose a specific visible series. It samples extrema for display and leaves the chart's original data and point IDs intact. Time axes use epoch milliseconds and their range labels are formatted in UTC. The navigator supports linear and time X axes. Custom consumers can read the chart's `viewportState()` signal and write a window via `setViewport()`.

## Test your charts

Use Vitest and `@ng-native/testing` to check selection, legend visibility and invalid data in your app. The [testing guide](https://charts-native.neuralui.org/docs/testing) includes the setup and a complete spec to copy.

## Español

El [catálogo interactivo](https://charts-native.neuralui.org/docs/catalog) incluye orientación horizontal del eje de valores, estilos por serie, etiquetas giradas, tramas y degradados por sector, redes fijas o por capas, velas con ancho por volumen y formas por evento. Abre una demo y despliega su código para copiar los datos y opciones actuales.

Neural Charts Native renderiza gráficas interactivas para aplicaciones Angular Native en iOS y Android. Usa Angular 22.2 o posterior dentro de 22.x, Angular Native 0.33.x o 0.34.x, Expo SDK 58 compatible, React Native 0.88.x y `react-native-svg@15.15.4` en móvil o `15.16.0` con el host precompilado de escritorio. Mantén los paquetes `@ng-native/*` en la misma línea y configura Metro y `GestureRoot` con la [guía de instalación](https://charts-native.neuralui.org/docs/installation).

```sh
npm install @neural-charts/native@beta
```

Importa `NativeDataChart` en la pantalla, añádelo a `imports` y pasa datos y opciones tipados a `<neu-c-chart>`. El [ejemplo anterior](#get-started) muestra cómo recibir los datos de una serie desde el componente padre. Sigue la [guía de la primera gráfica](https://charts-native.neuralui.org/charts/line/basic) para preparar los datos y probar el resultado.

Consulta el [catálogo de gráficas](https://charts-native.neuralui.org/docs/catalog), la [API](https://charts-native.neuralui.org/docs/api) y las guías de [accesibilidad](https://charts-native.neuralui.org/docs/accessibility) y [pruebas](https://charts-native.neuralui.org/docs/testing).

## Develop the library
Run `npm ci` followed by `npm run verify` to compile the library, run the package tests and validate the distribution. The package checks build a fresh distribution. CI also packs the beta, installs it with Neural Native in a clean consumer using npm's peer resolution, and checks the chart screen with Angular's strict template compiler. The library is released under the [MIT License](LICENSE). Third-party terms are recorded in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
