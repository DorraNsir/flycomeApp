import { BadRequestException, type PipeTransform } from '@nestjs/common';
import { type ApiErrorBody, toFieldErrors } from '@flycome/shared';
import type { z } from 'zod';

/** Validates a request body with a schema from `@flycome/shared`. */
export class ZodPipe<Schema extends z.ZodType> implements PipeTransform<unknown, z.output<Schema>> {
  constructor(private readonly schema: Schema) {}

  transform(value: unknown): z.output<Schema> {
    const result = this.schema.safeParse(value ?? {});
    if (result.success) return result.data;
    throw new BadRequestException({
      message: 'Vérifiez les champs signalés',
      fieldErrors: toFieldErrors(result.error),
    } satisfies ApiErrorBody);
  }
}
