import type { Inspection, Notice, User, UserSettings } from '../shared/domain';
import { demoCredentials } from '../shared/domain';
import { performanceInspections, seededInspections } from './fixtures';

interface Database {
  active: boolean;
  profile: User;
  settings: UserSettings;
  inspections: Inspection[];
  notifications: Notice[];
}

const datasetKey = 'roadvision.dataset.v1';

function performanceDataset() {
  return sessionStorage.getItem(datasetKey) === 'performance';
}

function storageKey(namespace: 'database' | 'scenario') {
  return `roadvision.${namespace}${performanceDataset() ? '.performance' : ''}.v1`;
}
const scenarios = ['normal', 'slow', 'empty', 'history-error', 'detection-error', 'benchmark-error', 'no-benchmark'];

function seed(empty = false): Database {
  const createInspections = performanceDataset() ? performanceInspections : seededInspections;
  const inspections = empty ? [] : createInspections();
  return {
    active: false,
    profile: { id: 'researcher', name: 'Alex Morgan', email: demoCredentials.email, role: 'Researcher' },
    settings: { defaultModelId: 'optimized', defaultDeviceId: 'mobile', detectionNotifications: true },
    inspections,
    notifications: inspections.slice(-2).reverse().map((inspection, index) => ({
      id: `notice-${inspection.id}`, title: 'Inspection complete',
      description: `${inspection.filename} · ${inspection.defects.length} defects`,
      createdAt: inspection.createdAt, inspectionId: inspection.id, read: index > 0,
    })),
  };
}

export function configureMock() {
  const params = new URLSearchParams(window.location.search);
  const dataset = params.get('dataset');
  if (dataset === 'performance' || dataset === 'standard') sessionStorage.setItem(datasetKey, dataset);
  const key = storageKey('database');
  const scenarioKey = storageKey('scenario');
  if (params.get('reset') === '1') {
    localStorage.removeItem(key);
    sessionStorage.removeItem(scenarioKey);
  }
  const requested = params.get('mock');
  if (requested && scenarios.includes(requested)) {
    sessionStorage.setItem(scenarioKey, requested);
    if (requested === 'empty') {
      const database = readDatabase();
      writeDatabase({ ...database, inspections: [], notifications: [] });
    }
  }
  if (params.has('mock') || params.has('reset') || params.has('dataset')) {
    params.delete('dataset');
    params.delete('mock');
    params.delete('reset');
    const search = params.toString();
    history.replaceState(null, '', `${location.pathname}${search ? `?${search}` : ''}${location.hash}`);
  }
}

export function currentScenario() {
  return sessionStorage.getItem(storageKey('scenario')) ?? 'normal';
}

export function readDatabase(): Database {
  const key = storageKey('database');
  const raw = localStorage.getItem(key);
  if (raw) {
    try {
      return JSON.parse(raw) as Database;
    } catch {
      localStorage.removeItem(key);
    }
  }
  const database = seed(currentScenario() === 'empty');
  writeDatabase(database);
  return database;
}

export function writeDatabase(database: Database) {
  localStorage.setItem(storageKey('database'), JSON.stringify(database));
}
