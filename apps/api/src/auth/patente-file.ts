import { BadRequestException } from '@nestjs/common';
import { type ApiErrorBody, PATENTE_FIELD } from '@flycome/shared';

const SIGNATURES = [
  { mimeType: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mimeType: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47] },
];

/** Reads the type from the content: the one declared by the client cannot be trusted. */
export function toPatente(content: Buffer) {
  const match = SIGNATURES.find(({ bytes }) => bytes.every((byte, i) => content[i] === byte));
  if (!match) {
    const message = 'La photo de la patente doit être une image JPEG ou PNG';
    throw new BadRequestException({
      message,
      fieldErrors: { [PATENTE_FIELD]: message },
    } satisfies ApiErrorBody);
  }
  return { mimeType: match.mimeType, data: new Uint8Array(content) };
}
