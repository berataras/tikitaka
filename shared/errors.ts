export class CodedError extends Error {
  code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

const hasCode = (err: unknown): err is { code: unknown } => typeof err === 'object' && err !== null && 'code' in err;

export const errorCode = (err: unknown) => (hasCode(err) && typeof err.code === 'string' ? err.code : undefined);
export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err));
