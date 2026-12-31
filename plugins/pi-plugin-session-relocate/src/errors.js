export class RelocateError extends Error {
  constructor(code, status, message, extra = {}) {
    super(message);
    this.name = "RelocateError";
    this.code = code;
    this.status = status;
    this.extra = extra;
  }
}

export function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}
