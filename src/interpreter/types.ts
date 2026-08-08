/**
 * Core types shared between the interpreter and UI.
 * These define the execution trace that the UI will display step-by-step.
 */

export type CType = 'int' | 'float' | 'char' | 'double' | 'void'

/** Represents a single variable in a scope. */
export interface Variable {
  name: string
  type: CType | `${CType}[]`
  value: number | string | (number | string)[]
  /** Indicates this variable was assigned/declared in the current step. */
  justChanged: boolean
}

/** A scope within a function or block. */
export interface Scope {
  kind: 'global' | 'function' | 'block'
  label: string // e.g., function name or "global"
  variables: Variable[]
}

/** A single frame in the call stack during execution. */
export interface CallStackFrame {
  functionName: string
  args: { name: string; value: Variable['value'] }[]
  returnLine: number // Line number where the call occurred
  scopes: Scope[] // Nested scopes within this frame
}

/** An event that occurred at a step — used for UI coloring/icons. */
export type StepEvent =
  | { type: 'declare'; variable: string }
  | { type: 'assign'; variable: string }
  | { type: 'condition'; result: boolean }
  | { type: 'call'; function: string }
  | { type: 'return'; function: string; value?: Variable['value'] }
  | { type: 'loop-iteration' }
  | { type: 'output'; text: string }
  | { type: 'program-start' }
  | { type: 'program-end' }

/** A single step in the execution trace. */
export interface Step {
  index: number
  line: number // 1-based source line
  description: string // Human-readable explanation of what just happened
  globals: Scope // Global variables at this step
  callStack: CallStackFrame[] // Function call stack at this step
  stdout: string // Accumulated output up to this step
  event: StepEvent // Categorized event for UI presentation
}

/** Result of compiling and running a program. */
export interface RunResult {
  steps: Step[]
  error?: {
    kind: 'CompileError' | 'RuntimeError'
    line: number
    message: string
    code?: string
  }
  truncated?: boolean // True if step cap was reached
}
