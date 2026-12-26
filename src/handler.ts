import type { Context } from 'aws-lambda';
import { Logger } from '@aws-lambda-powertools/logger';
import { Metrics, MetricUnit } from '@aws-lambda-powertools/metrics';
import { Tracer } from '@aws-lambda-powertools/tracer';

const logger = new Logger();
const metrics = new Metrics();
const tracer = new Tracer();

export async function handler(_event: unknown, context: Context) {
  logger.addContext(context);
  const parent = tracer.getSegment();
  const operation = parent?.addNewSubsegment('demo.work');

  try {
    operation?.addAnnotation('demo_path', 'invoke');
    logger.info('Demo completed', { operation: 'demo.work' });
    metrics.addMetric('DemoRequests', MetricUnit.Count, 1);
    return { ok: true };
  } finally {
    operation?.close();
    metrics.publishStoredMetrics();
  }
}
