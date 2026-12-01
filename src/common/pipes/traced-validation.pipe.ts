import { ArgumentMetadata, Injectable, ValidationPipe } from '@nestjs/common';
import { logTrace } from '../utils/lifecycle-trace';
import { currentRequestId } from '../utils/request-context';

/**
 * ValidationPipe subclass that emits a lifecycle trace line when body validation
 * runs. Registered globally in main.ts with transform/whitelist/forbidNonWhitelisted.
 */
@Injectable()
export class TracedValidationPipe extends ValidationPipe {
  transform(value: unknown, metadata: ArgumentMetadata) {
    if (metadata.type === 'body') {
      logTrace(currentRequestId(), 'pipe:validation');
    }
    return super.transform(value, metadata);
  }
}
