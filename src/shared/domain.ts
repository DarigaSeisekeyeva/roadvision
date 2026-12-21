export const defectTypes = {
  pothole: { label: 'Pothole', color: '#0d9186', soft: '#e5f5f1' },
  longitudinal: { label: 'Longitudinal Crack', color: '#5285e1', soft: '#eaf1ff' },
  transverse: { label: 'Transverse Crack', color: '#efac42', soft: '#fff4de' },
  alligator: { label: 'Alligator Crack', color: '#9373db', soft: '#f2ebff' },
};
export type DefectType = keyof typeof defectTypes;
export const defectEntries = Object.entries(defectTypes) as [DefectType, (typeof defectTypes)[DefectType]][];

export interface User { id: string; name: string; email: string; role: 'Researcher'; avatarUrl?: string | null }
export interface ProfileUpdate { name: string; avatarUrl?: string | null }
export interface UserSettings { defaultModelId: string; defaultDeviceId: string; detectionNotifications: boolean }
export interface Model {
  id: string;
  name: string;
  version: string;
  type: 'Baseline' | 'Optimized';
  size: number;
  description: string;
}
export interface Device { id: string; name: string; description: string }
export interface Sample { id: string; name: string; filename: string; imageUrl: string; description: string }
export interface Box { x: number; y: number; width: number; height: number }
export interface Defect { id: string; type: DefectType; confidence: number; box?: Box }
export interface Inspection {
  id: string;
  filename: string;
  sampleId?: string;
  imageUrl?: string;
  model: Model;
  createdAt: string;
  inferenceMs: number;
  defects: Defect[];
}
export interface Notice { id: string; title: string; description: string; createdAt: string; inspectionId: string; read: boolean }
export interface DetectionRequest { operationId: string; filename: string; sampleId?: string; modelId: string }
export interface DetectionResponse { inspection: Inspection; notification?: Notice }

export const metricSpecs = [
  { id: 'map', label: 'mAP@0.5', unit: '%', higher: true },
  { id: 'precision', label: 'Precision', unit: '%', higher: true },
  { id: 'recall', label: 'Recall', unit: '%', higher: true },
  { id: 'inference', label: 'Inference time', unit: 'ms', higher: false },
  { id: 'size', label: 'Model size', unit: 'MB', higher: false },
  { id: 'memory', label: 'Memory usage', unit: 'MB', higher: false },
  { id: 'fps', label: 'Throughput', unit: 'FPS', higher: true },
] as const;
export type Metric = (typeof metricSpecs)[number];
export type MetricId = Metric['id'];
export interface Benchmark {
  deviceId: string;
  dataset: string;
  inputSize: string;
  evaluation: string;
  results: { modelId: string; metrics: Partial<Record<MetricId, number>> }[];
}

export const demoCredentials = { email: 'researcher@roadvision.demo', password: 'roadvision-demo' };

const dayFormatter = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' });

export function dayLabel(date: string) {
  return dayFormatter.format(new Date(date));
}

export function dateTime(date: string) {
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date));
}
