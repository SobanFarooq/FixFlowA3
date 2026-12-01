import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/**
 * Validate a numeric route id: must be a positive integer.
 * Rejects malformed values ("abc", "1.5", "") and non-positive values with 400.
 * Accepts either a raw string (when this pipe runs first) or an already-parsed
 * number (when the global transform pipe has converted it first).
 */
@Injectable()
export class PositiveIntPipe implements PipeTransform<string | number, number> {
  transform(value: string | number): number {
    let parsed: number;
    if (typeof value === 'number') {
      parsed = value;
    } else if (typeof value === 'string' && /^\d+$/.test(value)) {
      parsed = Number(value);
    } else {
      throw new BadRequestException('Route id must be a positive integer');
    }
    if (!Number.isSafeInteger(parsed) || parsed <= 0) {
      throw new BadRequestException('Route id must be a positive integer');
    }
    return parsed;
  }
}
