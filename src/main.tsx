import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/geist';
import '@fontsource/ibm-plex-mono/latin-500.css';
import { App } from './app/app';
import { createStore } from './app/store';
import './styles.css';

const root = createRoot(document.getElementById('root')!);

async function start() {
  try {
    const { startMockApi } = await import('./mocks/browser');
    const store = createStore(await startMockApi());
    root.render(<Provider store={store}><BrowserRouter><App /></BrowserRouter></Provider>);
  } catch {
    root.render(<main className="launch-state"><div className="state-card state-error" role="alert">
      <strong>RoadVision could not start the workspace.</strong>
      <p>Open the workspace on localhost or HTTPS with browser storage and service workers enabled.</p>
      <button className="button secondary" onClick={() => location.reload()}>Reload workspace</button>
    </div></main>);
  }
}

void start();
