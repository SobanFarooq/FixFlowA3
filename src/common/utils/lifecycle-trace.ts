import { Logger } from '@nestjs/common';

const traceLogger = new Logger('LifecycleTrace');

/**
 * Emit a single lifecycle trace line when LIFECYCLE_TRACE is enabled.
 * Never pass sensitive data here: only a request id and a stage name.
 */
export function logTrace(requestId: string | undefined, stage: string): void {
  if ((process.env.LIFECYCLE_TRACE ?? 'true').toLowerCase() !== 'true') {
    return;
  }
  traceLogger.log(`[${requestId ?? 'no-id'}] ${stage}`);
}
