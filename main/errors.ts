import { isRecord } from '../shared/pattern-core';

export class CodedError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export const errorCode = (err: unknown) => (isRecord(err) && typeof err.code === 'string' ? err.code : undefined);
