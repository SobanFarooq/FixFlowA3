import { AsyncLocalStorage } from 'async_hooks';

/**
 * Per-request async context so components that do not receive the ExecutionContext
 * (such as the global ValidationPipe) can still read the current request id for
 * lifecycle tracing. State is scoped to the request and never shared globally.
 */
export interface RequestContext {
  requestId: string;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();

export function currentRequestId(): string | undefined {
  return requestContext.getStore()?.requestId;
}
