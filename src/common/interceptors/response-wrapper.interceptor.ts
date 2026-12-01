import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { logTrace } from '../utils/lifecycle-trace';

export interface WrappedResponse<T> {
  success: true;
  data: T;
  requestId: string | undefined;
}

/**
 * Wrap successful JSON responses as { success: true, data, requestId }.
 * - Does not catch errors: Nest's standard exception responses pass through.
 * - Does not wrap twice: if the payload is already wrapped, it is returned as-is.
 * - Preserves the HTTP status code set by the controller.
 */
@Injectable()
export class ResponseWrapperInterceptor<T> implements NestInterceptor<T, WrappedResponse<T> | T> {
  intercept(context: ExecutionContext, next: CallHandler<T>): Observable<WrappedResponse<T> | T> {
    const request = context.switchToHttp().getRequest();
    logTrace(request?.requestId, 'interceptor:before');

    return next.handle().pipe(
      map((data) => {
        logTrace(request?.requestId, 'interceptor:after');
        if (
          data &&
          typeof data === 'object' &&
          (data as any).success === true &&
          'data' in (data as any) &&
          'requestId' in (data as any)
        ) {
          return data;
        }
        return { success: true, data, requestId: request?.requestId };
      }),
    );
  }
}
