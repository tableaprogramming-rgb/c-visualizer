/**
 * Public API for the C interpreter.
 * Compiles and executes a C source string, producing a precomputed trace.
 */

import type { RunResult } from './types'

/**
 * Compiles and runs a C source program, returning a precomputed execution trace.
 *
 * Currently a placeholder — will implement lexer → parser → tracer pipeline.
 */
export function compileAndRun(_source: string): RunResult {
  return {
    steps: [],
  }
}
