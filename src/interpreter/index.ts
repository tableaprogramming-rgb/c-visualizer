/**
 * Public API for the C interpreter.
 * Compiles and executes a C source string, producing a precomputed trace.
 */

import type { RunResult } from './types'
import { lex } from './lexer'
import { parseProgram } from './parser'
import { traceProgram } from './tracer'
import { CompileError, RuntimeError } from './errors'

export type { RunResult }

/**
 * Compiles and runs a C source program, returning a precomputed execution trace.
 *
 * Pipeline: Lexer → Parser → Tracer
 * Returns either a successful trace (steps + stdout) or an error.
 */
export function compileAndRun(source: string): RunResult {
  try {
    // Step 1: Tokenize
    const tokens = lex(source)

    // Step 2: Parse
    const program = parseProgram(tokens)

    // Step 3: Execute
    const result = traceProgram(program)

    return {
      steps: result.steps,
      error: result.error
        ? {
            kind: result.error.kind,
            line: result.error.line,
            message: result.error.message,
            code: result.error.code,
          }
        : undefined,
      truncated: result.truncated,
    }
  } catch (error) {
    // Handle ParseError (thrown by parser)
    if (error && typeof error === 'object' && 'kind' in error && error.kind === 'ParseError') {
      const parseErr = error as any
      return {
        steps: [],
        error: {
          kind: 'CompileError',
          line: parseErr.line,
          message: parseErr.message,
          code: 'SYNTAX_ERROR',
        },
      }
    }

    // Convert lexer/parser errors to RunResult errors
    if (error instanceof CompileError) {
      return {
        steps: [],
        error: {
          kind: 'CompileError',
          line: error.line,
          message: error.message,
          code: 'SYNTAX_ERROR',
        },
      }
    }

    if (error instanceof RuntimeError) {
      return {
        steps: [],
        error: {
          kind: 'RuntimeError',
          line: error.line,
          message: error.message,
          code: error.code,
        },
      }
    }

    // Unexpected error — likely an interpreter bug
    return {
      steps: [],
      error: {
        kind: 'RuntimeError',
        line: 0,
        message: `Internal error: ${error instanceof Error ? error.message : String(error)}`,
        code: 'INVALID_OPERATION',
      },
    }
  }
}

export { CompileError, RuntimeError }
