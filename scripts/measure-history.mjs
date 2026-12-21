/* global console, document, MutationObserver, PerformanceObserver, performance, requestAnimationFrame, URL */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';

const [label, origin, directory, repetitions = '5'] = process.argv.slice(2);
if (!label || !origin || !directory) {
  throw new Error('Usage: node scripts/measure-history.mjs LABEL ORIGIN OUTPUT_DIRECTORY [REPETITIONS]');
}
await mkdir(directory, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
const viewport = { width: 1440, height: 900 };

function beforePage() {
  const state = { times: {}, longTasks: [] };
  globalThis.roadvisionLab = state;
  new PerformanceObserver((list) => {
    state.longTasks.push(...list.getEntries().map(({ startTime, duration }) => ({ startTime, duration })));
  }).observe({ type: 'longtask', buffered: true });
  const nextPaintOpportunity = (name) => {
    if (state.times[name] !== undefined) return;
    state.times[name] = null;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      state.times[name] = performance.now();
      performance.mark(`roadvision:${name}`);
    }));
  };
  new MutationObserver(() => {
    const text = document.querySelector('.table-footer')?.textContent;
    if (text === '5000 inspections') nextPaintOpportunity('historyReady');
    if (text === '2500 inspections') nextPaintOpportunity('filterReady');
    if (document.querySelector('.benchmark-table')) nextPaintOpportunity('benchmarkReady');
  }).observe(document, { subtree: true, childList: true, characterData: true });
  document.addEventListener('pointerdown', (event) => {
    if (event.target.closest('[role=option]')?.textContent?.trim() === 'Optimized CNN') {
      state.times.filterStart = event.timeStamp;
      performance.mark('roadvision:filterStart');
    }
    if (event.target.closest('nav a')?.getAttribute('href') === '/models') {
      state.times.benchmarkStart = event.timeStamp;
      performance.mark('roadvision:benchmarkStart');
    }
  }, true);
}

async function scripts(page) {
  return page.evaluate(() => performance.getEntriesByType('resource')
    .filter((item) => new URL(item.name).pathname.endsWith('.js'))
    .map((item) => ({
      path: new URL(item.name).pathname,
      bytes: item.encodedBodySize,
      duration: item.duration,
    })));
}

async function collect(index) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: 'en-US', timezoneId: 'UTC' });
  try {
    await context.addInitScript(beforePage);
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    await session.send('Network.enable');
    await session.send('Network.setCacheDisabled', { cacheDisabled: true });
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    await page.goto(`${origin}/inspections?dataset=performance`);
    const login = page.getByRole('button', { name: 'Continue with demo account' });
    await login.waitFor();
    const signInScripts = await scripts(page);
    await login.click();
    await page.locator('.table-footer').getByText('5000 inspections', { exact: true }).waitFor({ timeout: 45_000 });
    await session.send('Network.clearBrowserCache');

    if (process.env.ROADVISION_TRACE && index === 0) {
      await session.send('Tracing.start', {
        categories: 'devtools.timeline,v8,blink.user_timing,loading,toplevel,disabled-by-default-devtools.timeline',
        transferMode: 'ReturnAsStream',
      });
    }
    await page.reload();
    await page.waitForFunction(() => typeof globalThis.roadvisionLab.times.historyReady === 'number', undefined, { timeout: 45_000 });
    const historyScripts = await scripts(page);
    const rows = await page.locator('.history-card tbody tr:not([aria-hidden=true])').count();
    const domElements = await page.evaluate(() => document.querySelectorAll('*').length);
    await page.getByRole('combobox', { name: 'Model', exact: true }).click();
    await page.getByRole('option', { name: 'Optimized CNN', exact: true }).click();
    await page.waitForFunction(() => typeof globalThis.roadvisionLab.times.filterReady === 'number', undefined, { timeout: 45_000 });

    const { times, longTasks } = await page.evaluate(() => globalThis.roadvisionLab);
    if (process.env.ROADVISION_TRACE && index === 0) {
      const complete = new Promise((resolve) => session.once('Tracing.tracingComplete', resolve));
      await session.send('Tracing.end');
      const { stream } = await complete;
      const chunks = [];
      let finished = false;
      while (!finished) {
        const part = await session.send('IO.read', { handle: stream });
        chunks.push(part.data);
        finished = part.eof;
      }
      await session.send('IO.close', { handle: stream });
      await writeFile(join(directory, `${label}-chrome-trace.json`), chunks.join(''));
      await page.screenshot({ path: join(directory, `${label}-history.png`) });
    }
    await page.getByRole('navigation').getByRole('link', { name: 'Model performance' }).click();
    await page.waitForFunction(() => typeof globalThis.roadvisionLab.times.benchmarkReady === 'number', undefined, { timeout: 45_000 });
    const benchmark = await page.evaluate(() => globalThis.roadvisionLab.times);
    return {
      rows,
      domElements,
      historyMs: times.historyReady,
      filterMs: times.filterReady - times.filterStart,
      maxHistoryLongTaskMs: Math.max(0, ...longTasks.filter((entry) => entry.startTime < times.historyReady).map((entry) => entry.duration)),
      signInScripts,
      historyScripts,
      benchmarkMs: benchmark.benchmarkReady - benchmark.benchmarkStart,
    };
  } finally {
    await context.close();
  }
}

try {
  for (let index = 0; index < Number(repetitions); index++) {
    const sample = await collect(index);
    for (const metric of ['historyMs', 'filterMs', 'benchmarkMs']) {
      if (!Number.isFinite(sample[metric]) || sample[metric] < 0) throw new Error(`Invalid ${metric}: ${sample[metric]}`);
    }
    results.push(sample);
    console.log(label, index + 1, sample.rows, Math.round(sample.historyMs), Math.round(sample.filterMs), Math.round(sample.benchmarkMs));
  }
  await writeFile(join(directory, `${label}-chrome.json`), JSON.stringify({ label, origin, browser: browser.version(), viewport, cpuSlowdown: 4, results }, null, 2));
} finally {
  await browser.close();
}
