/**
 * Error types for compile-time and runtime errors.
 * These are displayed to students in a friendly, educational way.
 */

export type ErrorCode =
  | 'DIVISION_BY_ZERO'
  | 'ARRAY_OUT_OF_BOUNDS'
  | 'UNDEFINED_FUNCTION'
  | 'UNDEFINED_VARIABLE'
  | 'TYPE_MISMATCH'
  | 'MISSING_RETURN'
  | 'STEP_LIMIT_EXCEEDED'
  | 'INVALID_OPERATION'

export class CompileError extends Error {
  kind = 'CompileError' as const

  constructor(
    public line: number,
    public column: number | undefined,
    message: string,
    public hint?: string,
  ) {
    super(message)
    this.name = 'CompileError'
  }
}

export class RuntimeError extends Error {
  kind = 'RuntimeError' as const

  constructor(
    public line: number,
    public code: ErrorCode,
    message: string,
    public hint?: string,
  ) {
    super(message)
    this.name = 'RuntimeError'
  }
}
