# RoadVision — Assignment 2

Detection history processes 5,000 deterministic road inspection records. The experiment compares the original rendering path with memoization, a windowed table, and route-level code splitting. The inspection results and CNN benchmark data are fixtures.

| Version | Tag | Purpose |
| --- | --- | --- |
| Assignment 1 | [assignment-1-original](https://github.com/DarigaSeisekeyeva/roadvision/tree/assignment-1-original) | Original submission. |
| Baseline | [assignment-2-baseline](https://github.com/DarigaSeisekeyeva/roadvision/tree/assignment-2-baseline) | Original rendering and loading with the larger fixture. |
| Optimized | [assignment-2-optimized](https://github.com/DarigaSeisekeyeva/roadvision/tree/assignment-2-optimized) | Full optimization and verification. |

The [optimized build with the Clear and search fix](https://github.com/DarigaSeisekeyeva/roadvision/tree/assignment-2-optimized-fix) is available for the demo. Use the two measured tags above to reproduce the comparison.

## Reproduce the comparison

Check out the two tags in separate directories. Run **npm ci** and **npm run build** in each. Run these commands in the baseline and optimized checkouts, respectively.

~~~sh
npm run preview -- --port 43171 --strictPort
npm run preview -- --port 43177 --strictPort
~~~

Open **/inspections?dataset=performance** in each app and choose **Continue with demo account**. History should contain 5,000 inspections. Select **Optimized CNN** to display 2,500 results. Clear the filter and sort oldest first to find **road_survey_00001.jpg**. Search and open an inspection, then use the **Detection history** link to check that its filters survive the round trip. On Dashboard choose **All time** to include the complete fixed fixture.

From the optimized checkout run the same measurement script against both previews. It opens a fresh browser context for each repetition, authenticates into the fixture, clears the HTTP cache and reloads History. Each run records the unfiltered History mount, applying the model filter, and the first transition to Model performance. It also collects JS resources on Sign in and History. The ROADVISION_TRACE setting adds a Chrome DevTools Performance trace and an app screenshot to the first repetition.

~~~sh
ROADVISION_TRACE=1 node scripts/measure-history.mjs baseline http://localhost:43171 ./test-results/performance 5
ROADVISION_TRACE=1 node scripts/measure-history.mjs optimized http://localhost:43177 ./test-results/performance 5
~~~

The recorded runs used Chrome 159.0.8154.108 on macOS 26.6.2, Apple M5 Pro with 24 GB RAM, viewport 1440 × 900, scale factor 1, en-US, UTC, disabled HTTP cache and 4× CPU throttling through CDP. The script timestamps the presentation opportunity after the expected result updates the table footer and two animation frames. These times include the app's mock work, rendering and layout. Chrome Performance traces provide a separate view of the main thread.

For the cold Sign in audit, run Lighthouse 12.8.2 with the Desktop preset against each port. The five audited runs per version used the same presets and a fresh Chrome for each run. This configuration is separate from the 4× CDP measurements above.

~~~sh
npx --yes lighthouse@12.8.2 'http://localhost:43171/sign-in?dataset=performance' --preset=desktop --only-categories=performance --chrome-flags='--headless --disable-extensions' --output=json --output=html --output-path=./test-results/performance/baseline-lighthouse
~~~

For component diagnosis open the Profiler in React DevTools on the development version of each tag. Start recording, sign in to the large History, select the same model filter and stop. Profiling screenshots show a selected commit. The production comparison table uses the five Chrome and Lighthouse runs.

## Results

| Metric (median of five runs) | Baseline | Optimized | Change |
| --- | ---: | ---: | ---: |
| Rendered history rows | 5,000 | 19 | −99.6% |
| DOM elements on History | 90,223 | 572 | −99.4% |
| History first rows, ms | 2,994 | 908 | −69.7% |
| Model filter, ms | 1,210 | 48 | −96.1% |
| Longest History main-thread task, ms | 1,091 | 61 | −94.4% |
| Sign in JS, kB | 372.4 | 216.6 | −41.8% |
| History JS, kB | 372.4 | 335.5 | −9.9% |
| History to Model performance, ms | 594 | 498 | −16.2% |
| Lighthouse LCP, ms | 708 | 568 | −19.8% |
| Lighthouse TBT, ms | 0 | 0 | unchanged |
| Lighthouse Performance, points | 100 | 100 | unchanged |

The model-filter median was 1,210.4 ms in baseline, 1,058.5 ms after memoization and formatter reuse, 47.5 ms after windowing, and 47.6 ms in the final build. The memoization stage still mounted all rows and its longest-task median went from 1,091 to 1,139 ms. The ranges overlap, so this difference is treated as inconclusive.

The complete production JS build increased from 1,199.7 kB to 1,219.9 kB uncompressed (+1.7%). On Sign in the transfer fell by 41.8%. Lighthouse TBT stayed at 0 ms and the Performance score stayed at 100.

The raw [measurements CSV](evidence/runs.csv) contains every repetition. The [resource inventory](evidence/route-resources.json) shows what loads before and after opening Dashboard on the optimized build.

### What changed

- **React.memo** keeps unchanged InspectionRow components from re-rendering their own content. Detail links consume the current history query separately so the Back link preserves the originating filters.
- **useMemo** builds a normalized filename index when the inspection collection changes and derives filtered and sorted rows from it. The date formatter is shared across rows.
- **useCallback** keeps the scroll-element getter stable and retains the virtualizer's ID getter while the filtered row collection is unchanged.
- **TanStack Virtual** mounts a visible window and overscan for large result sets. The native table reports the full row count and logical row indices. A compact result set uses the ordinary table.
- **React.lazy** and **Suspense** defer workspace routes. Letting Rollup use the Dashboard import boundary keeps Recharts in the Dashboard route. The optimized Network recording shows the route chunk after Dashboard navigation.

The full inspection collection stays in memory and the normalized search data adds a small retained structure. Windowing chiefly limits DOM and render work. It adds scroll, focus and row-position behavior to maintain. The total emitted JS grows despite the reduction in initially transferred JS. The local, single-machine traces support comparisons under the measured conditions.

## Screenshots and assessment

- React DevTools Profiler, table mount [baseline](evidence/baseline-react-profiler.png) and [optimized](evidence/optimized-react-profiler.png), model filter [baseline](evidence/baseline-react-filter-profiler.png) and [optimized](evidence/optimized-react-filter-profiler.png)
- Chrome DevTools Performance [baseline](evidence/baseline-chrome-performance.png) and [optimized](evidence/optimized-chrome-performance.png)
- Lighthouse [baseline](evidence/baseline-lighthouse.png) and [optimized](evidence/optimized-lighthouse.png)

| Assessment | Evidence |
| --- | --- |
| Analysis and bottlenecks, 4 points | 5,000-row baseline, React recordings, Chrome traces and Lighthouse runs. |
| Rendering optimization, 6 points | Memoized rows, memoized computations, stable virtualizer callbacks and windowing. |
| Lazy loading and bundles, 4 points | Workspace route boundary, Network resource inventory and before/after JS bytes. |
| Experimental evaluation, 4 points | Five runs per measured build, medians, changes, stages and trade-offs. |
| Code and documentation, 2 points | Preserved Assignment 1 workflows, automated checks and reproducible steps. |

For the oral defense, open the same history on both builds. Apply the same filter, compare the number of rendered rows in the profiler and show what changes in the Network panel. Explain the stages that yielded a measurable improvement and the metrics that stayed flat.
