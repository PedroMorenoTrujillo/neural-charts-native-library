# Changelog

## 0.1.0-beta.28

- Show UTC coordinates in temporal tooltips and accessibility readings while preserving numeric axes.
- Reset the scrubbing state when a chart session is destroyed during a drag.
- Pin Charts Core 1.0.1 to preserve zoom when a null viewport is rejected and clarify invalid scatter, bubble and radar point diagnostics.
- Report invalid data, null options and incomplete mixed-axis settings through planningError and recover when valid inputs return.

## 0.1.0-beta.27

- Align the pinned Charts Core dependency with stable Core 1.0.0; no chart API or renderer changes.

## 0.1.0-beta.26

- Support Angular Native 0.34.x alongside 0.33.x. Keep all @ng-native packages on the same release.
- Accept react-native-svg 15.16.0 for the prebuilt macOS host alongside 15.15.4 for mobile. Use Expo 58.1.2 and React Native 0.88.2 with Angular Native 0.34.0 on iOS.

## 0.1.0-beta.25

- Update Charts Core to 0.3.2 for faster chart planning and improved 3D label placement.

## 0.1.0-beta.24

- Align with Charts Core 0.3.0 and add optional 3D rendering for supported native charts.
- Support camera controls, selection of projected data and depth values in point tooltips.

## 0.1.0-beta.22 - 2026-12-09

- Keep the tooltip visible when touching and holding a chart point, and commit the selection on release.

## 0.1.0-beta.20 - 2026-12-03

- Count financial indicator paths and bars as visible marks so a chart with data does not show an empty-state message.

## 0.1.0-beta.19 - 2026-12-03

- Cover all chart types documented by Neural Charts Web 1.3.0 with the shared Core 0.1.7.
- Add Gantt schedules in horizontal and vertical layouts, milestone and dependency rendering, and grouping by resource.
- Add financial indicators, derived price charts, financial flags and volume by price.

## 0.1.0-beta.18 - 2026-12-03

- Align with Angular Native 0.33.0 and accept patch releases in the 0.33.x series.

## 0.1.0-beta.17 - 2026-12-02

- Align with Angular Native 0.32.0 and accept patch releases in the 0.32.x series.
- Support Expo 58.1 alongside Expo 58.0.16 and later patches in the 58.0.x series.

## 0.1.0-beta.16 - 2026-12-01

- Align with Angular Native 0.31.0 and accept patch releases in the 0.31.x series.

## 0.1.0-beta.15 - 2026-12-01

- Align with Angular Native 0.30.0 and accept patch releases in the 0.30.x series.

## 0.1.0-beta.14 - 2026-11-26

- Align with Angular Native 0.29.0 and accept patch releases in the 0.29.x series.

## 0.1.0-beta.13

- Expand regression tests for chart data, tooltips, viewport gestures, linked panels, drilldown and accessible chart controls.

## 0.1.0-beta.10 - 2026-11-24

- Add a range navigator for numeric and time line charts, with a compact overview, draggable handles and accessible controls.
- Synchronize the navigator with chart zoom and reset the horizontal range independently of the vertical range.

## 0.1.0-beta.9

- Correct mobile chart touch handling and accessible labels.

## 0.1.0-beta.8 - 2026-11-23

- Align the supported Angular Native baseline with 0.27.0.

## 0.1.0-beta.7 — 2026-11-21

- Align framework dependencies and exact Angular Native peers with 0.25.0, including the Angular 22.3 web mount fix and Android color-scheme improvements.
- Preserve the Core 0.1.3 and SVG 15.15.4 baseline, and verify installation alongside Neural Native 0.1.0-beta.9.
- Do not report missing Variwide widths when the user has hidden every series. Keep the diagnostic for source data that really has no positive widths.

## 0.1.0-beta.6 — 2026-11-17

- Align Angular Native peers with 0.23.0 and retain the separate Charts and Neural Native public APIs.
- Read the framework haptics availability signal when checking device feedback support.
