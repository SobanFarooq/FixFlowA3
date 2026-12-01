import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/**
 * Reject empty update bodies (e.g. {}) with 400.
 * Applied as a parameter pipe on PATCH routes.
 */
@Injectable()
export class NonEmptyBodyPipe implements PipeTransform {
  transform(value: unknown): unknown {
    if (value === null || value === undefined) {
      throw new BadRequestException('Request body must not be empty');
    }
    if (typeof value !== 'object' || Array.isArray(value)) {
      throw new BadRequestException('Request body must be a JSON object');
    }
    if (Object.keys(value as Record<string, unknown>).length === 0) {
      throw new BadRequestException('Request body must contain at least one field');
    }
    return value;
  }
}
