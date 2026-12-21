import type { Benchmark, Defect, DefectType, DetectionRequest, Device, Inspection, Model, Sample } from '../shared/domain';

export const models: Model[] = [
  { id: 'baseline', name: 'Baseline CNN', version: '1.0', type: 'Baseline', size: 24.8, description: 'Reference model prioritizing detection quality.' },
  { id: 'optimized', name: 'Optimized CNN', version: '1.1', type: 'Optimized', size: 8.2, description: 'Compact model for resource-constrained devices.' },
];
export const devices: Device[] = [
  { id: 'mobile', name: 'Mobile CPU', description: 'Mobile processor' },
  { id: 'edge', name: 'Edge Device', description: 'Embedded processor' },
  { id: 'desktop', name: 'Desktop CPU', description: 'Desktop reference processor' },
];
export const samples: Sample[] = [
  { id: 'pothole', name: 'Pothole segment', filename: 'road_segment_01.jpg', imageUrl: '/images/pothole.jpg', description: 'Pothole and longitudinal cracking' },
  { id: 'cracks', name: 'Cracked pavement', filename: 'crack_network_02.jpg', imageUrl: '/images/cracks.jpg', description: 'Alligator and transverse cracking' },
  { id: 'clear', name: 'Clear pavement', filename: 'clear_segment_03.jpg', imageUrl: '/images/clear.jpg', description: 'Successful zero-defect example' },
];

// Fractional coordinates in the source image's intrinsic rectangle.
const sampleDefects: Record<string, Omit<Defect, 'id'>[]> = {
  pothole: [
    { type: 'pothole', confidence: 0.97, box: { x: 0.39, y: 0.39, width: 0.45, height: 0.42 } },
    { type: 'longitudinal', confidence: 0.92, box: { x: 0.115, y: 0.01, width: 0.09, height: 0.46 } },
  ],
  cracks: [
    { type: 'alligator', confidence: 0.94, box: { x: 0.28, y: 0.40, width: 0.57, height: 0.48 } },
    { type: 'transverse', confidence: 0.89, box: { x: 0.16, y: 0.11, width: 0.81, height: 0.08 } },
  ],
  clear: [],
};

export function makeInspection(payload: DetectionRequest, model: Model, createdAt = new Date().toISOString()): Inspection {
  const sample = samples.find((item) => item.id === payload.sampleId);
  const predictions = sample ? sampleDefects[sample.id] : [{ type: 'pothole' as const, confidence: 0.88 }, { type: 'transverse' as const, confidence: 0.84 }];
  return {
    id: payload.operationId,
    filename: sample?.filename ?? payload.filename,
    sampleId: sample?.id,
    imageUrl: sample?.imageUrl,
    model,
    createdAt,
    inferenceMs: model.type === 'Optimized' ? 48.6 : 112.4,
    defects: predictions.map((defect, index) => ({ ...defect, id: `${payload.operationId}-${index}` })),
  };
}

export function seededInspections(): Inspection[] {
  const volume = [2, 1, 4, 3, 6, 4, 4];
  const timestamps = volume.flatMap((count, index) => Array.from({ length: count }, (_, offset) => {
    const date = new Date();
    date.setDate(date.getDate() - (volume.length - 1 - index) * 4);
    date.setHours(10, offset * 9, 0, 0);
    if (date.getTime() > Date.now()) date.setTime(Date.now() - (offset + 1) * 60_000);
    return date.toISOString();
  }));
  const historicalFiles = ['road_segment_042.jpg', 'highway_north_018.jpg', 'asphalt_sample_031.jpg', 'junction_east_007.jpg'];
  const cycle: DefectType[] = ['pothole', 'longitudinal', 'pothole', 'transverse', 'pothole', 'alligator', 'longitudinal'];
  return timestamps.map((createdAt, index) => {
    const sample = samples[index % samples.length];
    const id = `RV-${String(index + 1).padStart(4, '0')}`;
    const model = models[index % models.length];
    const inspection = makeInspection({ operationId: id, sampleId: sample.id, filename: sample.filename, modelId: model.id }, model, createdAt);
    if (index <= 19) {
      const count = [4, 2, 5, 3, 6, 0, 4][index % 7];
      return {
        ...inspection,
        imageUrl: undefined,
        sampleId: undefined,
        filename: `road_segment_${String(index + 7).padStart(3, '0')}.jpg`,
        defects: Array.from({ length: count }, (_, offset) => ({
          id: `${id}-${offset}`, type: cycle[(index + offset) % cycle.length], confidence: (88 + (index + offset * 2) % 12) / 100,
        })),
      };
    }
    return { ...inspection, filename: historicalFiles[23 - index] };
  });
}

export function performanceInspections(): Inspection[] {
  const firstInspection = Date.UTC(2026, 10, 5, 8);
  const interval = 8 * 60 * 1000;

  return Array.from({ length: 5_000 }, (_, index) => {
    const sequence = String(index + 1).padStart(5, '0');
    const sample = samples[index % samples.length];
    const model = models[index % models.length];
    const createdAt = new Date(firstInspection + index * interval).toISOString();
    const inspection = makeInspection({
      operationId: `RV-P-${sequence}`,
      modelId: model.id,
      sampleId: sample.id,
      filename: sample.filename,
    }, model, createdAt);

    return { ...inspection, filename: `road_survey_${sequence}.jpg` };
  });
}

export function benchmarkFor(deviceId: string): Benchmark {
  const resourceUse: Record<string, [number, number, number, number]> = {
    mobile: [112.4, 48.6, 156, 84],
    edge: [174.8, 72.2, 161, 89],
    desktop: [35.2, 18.8, 168, 96],
  };
  const [baselineLatency, optimizedLatency, baselineMemory, optimizedMemory] = resourceUse[deviceId];
  return {
    deviceId, dataset: 'RoadVision pavement reference set v1', inputSize: '640 × 640 px', evaluation: 'mAP at IoU 0.50',
    results: [
      { modelId: 'baseline', metrics: { map: 91.4, precision: 93.2, recall: 87.6, inference: baselineLatency, size: models[0].size, memory: baselineMemory, fps: +(1000 / baselineLatency).toFixed(1) } },
      { modelId: 'optimized', metrics: { map: 89.1, precision: 91.8, recall: 85.9, inference: optimizedLatency, size: models[1].size, memory: optimizedMemory, fps: +(1000 / optimizedLatency).toFixed(1) } },
    ],
  };
}
