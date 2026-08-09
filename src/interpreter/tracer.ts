/**
 * Tracer/Evaluator for C (subset).
 * Executes parsed AST and produces a precomputed execution trace.
 * Milestone 3: Straight-line programs only (no control flow).
 */

import type { Expression, Statement, Program, CType } from './ast'
import type { Variable, Scope, Step, StepEvent } from './types'
import { RuntimeError } from './errors'

// Step cap: halt and report infinite loop if exceeded
const STEP_CAP = 5000

interface Value {
  type: CType
  value: number | string | (number | string)[]
}

interface ExecutionState {
  // Variable storage: stack of scopes (innermost last)
  // Each function call creates new scopes, each block creates a scope
  scopes: Map<string, Value>[]

  // Call stack: for tracking function calls with return info
  callStack: {
    functionName: string
    returnLine: number
    args: { name: string; value: any }[]
    scopeDepth: number // How many scopes were active when function was called
  }[]

  // Output accumulator
  stdout: string

  // Execution trace
  steps: Step[]

  // Step counter for infinite loop detection
  stepCount: number

  // Program AST for function lookup
  program: Program

  // Control flow state
  shouldBreak: boolean
  shouldContinue: boolean
  shouldReturn: boolean
  returnValue?: any
}

export function traceProgram(program: Program): { steps: Step[]; stdout: string; error?: RuntimeError; truncated?: boolean } {
  const state: ExecutionState = {
    scopes: [new Map()], // Start with global scope
    callStack: [],
    stdout: '',
    steps: [],
    stepCount: 0,
    program,
    shouldBreak: false,
    shouldContinue: false,
    shouldReturn: false,
    returnValue: undefined,
  }

  try {
    // Find and execute main function
    const mainFunc = program.functions.find(f => f.name === 'main')
    if (!mainFunc) {
      throw new RuntimeError(0, 'UNDEFINED_FUNCTION', 'No main() function found')
    }

    // Add initial step
    addStep(state, 0, 'program-start', 'Program execution started')

    // Execute main's body
    executeBlock(state, mainFunc.body.statements)

    // Add final step
    addStep(state, mainFunc.body.line, 'program-end', 'Program execution completed')

    return {
      steps: state.steps,
      stdout: state.stdout,
    }
  } catch (error) {
    if (state.stepCount >= STEP_CAP) {
      return {
        steps: state.steps,
        stdout: state.stdout,
        error: new RuntimeError(0, 'STEP_LIMIT_EXCEEDED', 'Execution stopped: possible infinite loop (5000 step limit reached)'),
        truncated: true,
      }
    }

    if (error instanceof RuntimeError) {
      return {
        steps: state.steps,
        stdout: state.stdout,
        error,
      }
    }

    throw error
  }
}

// ============================================================================
// Statement Execution
// ============================================================================

function executeBlock(state: ExecutionState, statements: Statement[]): void {
  for (const stmt of statements) {
    if (state.shouldBreak || state.shouldContinue || state.shouldReturn) {
      break
    }
    executeStatement(state, stmt)
  }
}

function executeIfStmt(state: ExecutionState, stmt: any): void {
  const condition = evaluateExpression(state, stmt.condition)
  const isTruthy_ = isTruthy(condition.value)

  addStep(state, stmt.line, 'condition', `If condition evaluated to ${isTruthy_ ? 'true' : 'false'}`)

  if (isTruthy_) {
    executeStatement(state, stmt.thenBranch)
  } else if (stmt.elseBranch) {
    executeStatement(state, stmt.elseBranch)
  }
}

function executeForStmt(state: ExecutionState, stmt: any): void {
  // Create new scope for loop variables
  state.scopes.push(new Map())

  // Initialize
  if (stmt.init) {
    executeStatement(state, stmt.init)
  }

  // Loop
  while (true) {
    // Check condition
    if (stmt.condition) {
      const condition = evaluateExpression(state, stmt.condition)
      if (!isTruthy(condition.value)) {
        break
      }
    }

    // Execute body
    state.shouldContinue = false
    executeStatement(state, stmt.body)

    if (state.shouldBreak) {
      state.shouldBreak = false
      break
    }

    // Update
    if (stmt.update) {
      evaluateExpression(state, stmt.update)
    }

    addStep(state, stmt.line, 'loop-iteration', 'For loop iteration')
  }

  // Pop loop scope
  state.scopes.pop()
}

function executeWhileStmt(state: ExecutionState, stmt: any): void {
  while (true) {
    const condition = evaluateExpression(state, stmt.condition)
    if (!isTruthy(condition.value)) {
      break
    }

    addStep(state, stmt.line, 'condition', 'While condition evaluated to true')

    state.shouldContinue = false
    executeStatement(state, stmt.body)

    if (state.shouldBreak) {
      state.shouldBreak = false
      break
    }
  }
}

function executeDoWhileStmt(state: ExecutionState, stmt: any): void {
  do {
    state.shouldContinue = false
    executeStatement(state, stmt.body)

    if (state.shouldBreak) {
      state.shouldBreak = false
      break
    }

    const condition = evaluateExpression(state, stmt.condition)
    if (!isTruthy(condition.value)) {
      break
    }

    addStep(state, stmt.line, 'loop-iteration', 'Do-while loop iteration')
  } while (true)
}

function executeSwitchStmt(state: ExecutionState, stmt: any): void {
  const switchValue = evaluateExpression(state, stmt.expression)

  // Find starting index for execution (first matching case or default)
  let startIndex = -1

  for (let i = 0; i < stmt.cases.length; i++) {
    const caseClause = stmt.cases[i]
    if (caseClause.label === 'default') {
      // Remember default position but keep looking for matching case
      if (startIndex === -1) {
        startIndex = i
      }
    } else {
      const caseVal = evaluateExpression(state, caseClause.label)
      if (switchValue.value === caseVal.value) {
        startIndex = i
        break // Found exact match, use it
      }
    }
  }

  // Execute from startIndex onward (fall-through behavior)
  if (startIndex >= 0) {
    for (let i = startIndex; i < stmt.cases.length; i++) {
      const caseClause = stmt.cases[i]
      for (const caseStmt of caseClause.statements) {
        if (state.shouldBreak) {
          state.shouldBreak = false
          return
        }
        executeStatement(state, caseStmt)
      }
    }
  }
}

function executeStatement(state: ExecutionState, stmt: Statement): void {
  if (state.stepCount >= STEP_CAP) {
    throw new RuntimeError(stmt.line, 'STEP_LIMIT_EXCEEDED', 'Step limit exceeded')
  }

  switch (stmt.kind) {
    case 'ExprStmt':
      evaluateExpression(state, stmt.expression)
      break

    case 'VarDeclStmt': {
      for (const decl of stmt.declarators) {
        let value: number | string | (number | string)[]

        if (decl.arraySize !== undefined) {
          // Array declaration
          if (decl.initializer && Array.isArray(decl.initializer)) {
            // Array with initializer: int arr[] = {1, 2, 3}
            value = decl.initializer.map(expr => evaluateExpression(state, expr).value) as any
          } else {
            // Array without initializer: int arr[5]
            // Initialize with default values (0 for int/float, empty string for char)
            const defaultVal = stmt.declType === 'char' ? '' : 0
            value = new Array(decl.arraySize).fill(defaultVal)
          }
        } else if (decl.initializer) {
          if (Array.isArray(decl.initializer)) {
            // Array initializer without explicit size
            value = decl.initializer.map(expr => evaluateExpression(state, expr).value) as any
          } else {
            // Single initializer
            value = evaluateExpression(state, decl.initializer).value
          }
        } else {
          // Default scalar: 0 for numbers, empty string for char
          value = stmt.declType === 'char' ? '' : 0
        }

        // Store in current scope
        const scope = state.scopes[state.scopes.length - 1]
        scope.set(decl.name, { type: stmt.declType, value })

        // Record step
        addStep(state, stmt.line, 'declare', `Declared ${stmt.declType} ${decl.name} = ${formatValue(value)}`, decl.name)
      }
      break
    }

    case 'BlockStmt':
      // Create new scope for block
      state.scopes.push(new Map())
      executeBlock(state, stmt.statements)
      state.scopes.pop()
      break

    case 'ReturnStmt':
      if (stmt.value) {
        state.returnValue = evaluateExpression(state, stmt.value)
      } else {
        state.returnValue = { type: 'void', value: 0 }
      }
      addStep(state, stmt.line, 'return', `Return statement executed with value ${state.returnValue.value}`)
      state.shouldReturn = true
      break

    case 'BreakStmt':
      state.shouldBreak = true
      addStep(state, stmt.line, 'return', 'Break statement executed')
      break

    case 'ContinueStmt':
      state.shouldContinue = true
      addStep(state, stmt.line, 'return', 'Continue statement executed')
      break

    case 'IfStmt':
      executeIfStmt(state, stmt)
      break

    case 'ForStmt':
      executeForStmt(state, stmt)
      break

    case 'WhileStmt':
      executeWhileStmt(state, stmt)
      break

    case 'DoWhileStmt':
      executeDoWhileStmt(state, stmt)
      break

    case 'SwitchStmt':
      executeSwitchStmt(state, stmt)
      break

    default:
      const _exhaustive: never = stmt
      throw _exhaustive
  }
}

// ============================================================================
// Expression Evaluation
// ============================================================================

function evaluateExpression(state: ExecutionState, expr: Expression): Value {
  if (state.stepCount >= STEP_CAP) {
    throw new RuntimeError(expr.line, 'STEP_LIMIT_EXCEEDED', 'Step limit exceeded')
  }

  switch (expr.kind) {
    case 'IntLiteral':
      return { type: 'int', value: expr.value }

    case 'FloatLiteral':
      return { type: 'float', value: expr.value }

    case 'CharLiteral':
      return { type: 'char', value: String.fromCharCode(expr.value) }

    case 'StringLiteral':
      // String literals are not stored as variables; they're passed to printf
      return { type: 'char', value: expr.value }

    case 'Identifier': {
      const val = lookupVariable(state, expr.name)
      if (!val) {
        throw new RuntimeError(expr.line, 'UNDEFINED_VARIABLE', `Undefined variable: ${expr.name}`)
      }
      return val
    }

    case 'BinaryExpr':
      return evaluateBinaryExpr(state, expr)

    case 'UnaryExpr':
      return evaluateUnaryExpr(state, expr)

    case 'PostfixExpr': {
      const operandVal = evaluateExpression(state, expr.operand)
      const oldValue = operandVal.value
      const newValue = expr.operator === '++' ? toNumber(oldValue) + 1 : toNumber(oldValue) - 1
      updateVariable(state, expr.operand, newValue)
      // Return old value for postfix
      return { type: operandVal.type, value: oldValue }
    }

    case 'CallExpr':
      return evaluateCallExpr(state, expr)

    case 'ArrayAccessExpr': {
      const arrayVal = evaluateExpression(state, expr.array)
      const indexVal = evaluateExpression(state, expr.index)
      const index = toNumber(indexVal.value)

      if (!Array.isArray(arrayVal.value)) {
        throw new RuntimeError(expr.line, 'INVALID_OPERATION', 'Array access on non-array')
      }

      if (index < 0 || index >= arrayVal.value.length) {
        throw new RuntimeError(expr.line, 'ARRAY_OUT_OF_BOUNDS', `Array index ${index} out of bounds (size ${arrayVal.value.length})`)
      }

      return { type: 'int', value: arrayVal.value[index] }
    }

    case 'TernaryExpr': {
      const condition = evaluateExpression(state, expr.condition)
      return isTruthy(condition.value)
        ? evaluateExpression(state, expr.consequent)
        : evaluateExpression(state, expr.alternate)
    }

    case 'CastExpr': {
      const val = evaluateExpression(state, expr.operand)
      const numVal = toNumber(val.value)
      return { type: expr.targetType, value: numVal }
    }

    default:
      const _exhaustive: never = expr
      throw _exhaustive
  }
}

function evaluateBinaryExpr(state: ExecutionState, expr: any): Value {
  const left = evaluateExpression(state, expr.left)
  const right = evaluateExpression(state, expr.right)

  const l = toNumber(left.value)
  const r = toNumber(right.value)

  switch (expr.operator) {
    case '+':
      return { type: 'int', value: l + r }
    case '-':
      return { type: 'int', value: l - r }
    case '*':
      return { type: 'int', value: l * r }
    case '/':
      if (r === 0) {
        throw new RuntimeError(expr.line, 'DIVISION_BY_ZERO', 'Division by zero')
      }
      return { type: 'int', value: Math.floor(l / r) }
    case '%':
      if (r === 0) {
        throw new RuntimeError(expr.line, 'DIVISION_BY_ZERO', 'Modulo by zero')
      }
      return { type: 'int', value: l % r }
    case '==':
      return { type: 'int', value: l === r ? 1 : 0 }
    case '!=':
      return { type: 'int', value: l !== r ? 1 : 0 }
    case '<':
      return { type: 'int', value: l < r ? 1 : 0 }
    case '>':
      return { type: 'int', value: l > r ? 1 : 0 }
    case '<=':
      return { type: 'int', value: l <= r ? 1 : 0 }
    case '>=':
      return { type: 'int', value: l >= r ? 1 : 0 }
    case '&&':
      return { type: 'int', value: isTruthy(left.value) && isTruthy(right.value) ? 1 : 0 }
    case '||':
      return { type: 'int', value: isTruthy(left.value) || isTruthy(right.value) ? 1 : 0 }
    case '=': {
      // Assignment: update left side and return right value
      updateVariable(state, expr.left, right.value)
      const varName = getExprName(expr.left)
      addStep(state, expr.line, 'assign', `Assigned ${right.value} to ${varName}`, varName)
      return right
    }
    case '+=':
    case '-=':
    case '*=':
    case '/=':
    case '%=': {
      const oldVal = toNumber(left.value)
      let newVal = oldVal
      switch (expr.operator) {
        case '+=':
          newVal = oldVal + r
          break
        case '-=':
          newVal = oldVal - r
          break
        case '*=':
          newVal = oldVal * r
          break
        case '/=':
          if (r === 0) throw new RuntimeError(expr.line, 'DIVISION_BY_ZERO', 'Division by zero')
          newVal = Math.floor(oldVal / r)
          break
        case '%=':
          if (r === 0) throw new RuntimeError(expr.line, 'DIVISION_BY_ZERO', 'Modulo by zero')
          newVal = oldVal % r
          break
      }
      updateVariable(state, expr.left, newVal)
      const varName = getExprName(expr.left)
      addStep(state, expr.line, 'assign', `Updated ${varName} to ${newVal}`, varName)
      return { type: 'int', value: newVal }
    }
    default:
      throw new RuntimeError(expr.line, 'INVALID_OPERATION', `Unknown operator: ${expr.operator}`)
  }
}

function evaluateUnaryExpr(state: ExecutionState, expr: any): Value {
  const operand = evaluateExpression(state, expr.operand)

  switch (expr.operator) {
    case '-':
      return { type: 'int', value: -toNumber(operand.value) }
    case '!':
      return { type: 'int', value: isTruthy(operand.value) ? 0 : 1 }
    case '++': {
      if (!expr.isPrefix) {
        throw new RuntimeError(expr.line, 'INVALID_OPERATION', 'Postfix ++ should be handled separately')
      }
      const newVal = toNumber(operand.value) + 1
      updateVariable(state, expr.operand, newVal)
      return { type: 'int', value: newVal }
    }
    case '--': {
      if (!expr.isPrefix) {
        throw new RuntimeError(expr.line, 'INVALID_OPERATION', 'Postfix -- should be handled separately')
      }
      const newVal = toNumber(operand.value) - 1
      updateVariable(state, expr.operand, newVal)
      return { type: 'int', value: newVal }
    }
    default:
      throw new RuntimeError(expr.line, 'INVALID_OPERATION', `Unknown unary operator: ${expr.operator}`)
  }
}

function evaluateCallExpr(state: ExecutionState, expr: any): Value {
  // Special handling for printf
  if (expr.callee.name === 'printf') {
    return handlePrintf(state, expr.args, expr.line)
  }

  // Look up the function
  const func = state.program.functions.find(f => f.name === expr.callee.name)
  if (!func) {
    throw new RuntimeError(expr.line, 'UNDEFINED_FUNCTION', `Function ${expr.callee.name}() not found`)
  }

  // Evaluate arguments
  const argValues = expr.args.map((arg: Expression) => evaluateExpression(state, arg))

  // Create new scope for function with parameters
  const funcScope = new Map<string, Value>()
  for (let i = 0; i < func.params.length; i++) {
    const param = func.params[i]
    const argVal = argValues[i] || { type: param.type, value: 0 }
    funcScope.set(param.name, { type: param.type, value: argVal.value })
  }

  // Push call stack frame
  state.scopes.push(funcScope)
  state.callStack.push({
    functionName: expr.callee.name,
    returnLine: expr.line,
    args: func.params.map((p, i) => ({ name: p.name, value: argValues[i]?.value })),
    scopeDepth: state.scopes.length,
  })

  // Add call step
  addStep(state, expr.line, 'call', `Called ${expr.callee.name}()`)

  // Execute function body
  state.shouldReturn = false
  state.returnValue = undefined
  executeBlock(state, func.body.statements)

  // Capture return value
  const returnVal = state.returnValue || { type: func.returnType, value: 0 }
  state.returnValue = undefined

  // Reset control flow flags (they are local to the function call)
  state.shouldReturn = false
  state.shouldBreak = false
  state.shouldContinue = false

  // Pop call stack
  state.callStack.pop()
  state.scopes.pop()

  // Add return step
  addStep(state, expr.line, 'return', `Returned from ${expr.callee.name}()`)

  return returnVal
}

// ============================================================================
// printf Implementation
// ============================================================================

function handlePrintf(state: ExecutionState, args: Expression[], line: number): Value {
  if (args.length === 0) {
    throw new RuntimeError(line, 'INVALID_OPERATION', 'printf requires at least a format string')
  }

  const formatVal = evaluateExpression(state, args[0])
  const format = String(formatVal.value)

  let output = ''
  let argIndex = 1
  let i = 0

  while (i < format.length) {
    if (format[i] === '%' && i + 1 < format.length) {
      const specifier = format[i + 1]
      if (specifier === '%') {
        output += '%'
        i += 2
      } else if (specifier === 'd' || specifier === 'i') {
        // Integer
        if (argIndex < args.length) {
          const val = evaluateExpression(state, args[argIndex])
          output += String(Math.floor(toNumber(val.value)))
          argIndex++
        }
        i += 2
      } else if (specifier === 'f') {
        // Float
        if (argIndex < args.length) {
          const val = evaluateExpression(state, args[argIndex])
          output += String(toNumber(val.value))
          argIndex++
        }
        i += 2
      } else if (specifier === 'c') {
        // Character
        if (argIndex < args.length) {
          const val = evaluateExpression(state, args[argIndex])
          const charCode = Math.floor(toNumber(val.value))
          output += String.fromCharCode(charCode)
          argIndex++
        }
        i += 2
      } else if (specifier === 's') {
        // String
        if (argIndex < args.length) {
          const val = evaluateExpression(state, args[argIndex])
          output += String(val.value)
          argIndex++
        }
        i += 2
      } else {
        output += format[i]
        i++
      }
    } else if (format[i] === '\\' && i + 1 < format.length) {
      const escaped = format[i + 1]
      switch (escaped) {
        case 'n':
          output += '\n'
          i += 2
          break
        case 't':
          output += '\t'
          i += 2
          break
        case '\\':
          output += '\\'
          i += 2
          break
        default:
          output += format[i]
          i++
      }
    } else {
      output += format[i]
      i++
    }
  }

  state.stdout += output
  addStep(state, line, 'output', `printf output: ${formatValue(output)}`)

  return { type: 'int', value: output.length }
}

// ============================================================================
// Variable Management
// ============================================================================

function lookupVariable(state: ExecutionState, name: string): Value | undefined {
  // Search from innermost scope outward
  for (let i = state.scopes.length - 1; i >= 0; i--) {
    const val = state.scopes[i].get(name)
    if (val) return val
  }
  return undefined
}

function updateVariable(state: ExecutionState, lvalue: Expression, newValue: any): void {
  if (lvalue.kind === 'Identifier') {
    // Find scope containing this variable
    for (let i = state.scopes.length - 1; i >= 0; i--) {
      if (state.scopes[i].has(lvalue.name)) {
        const oldVal = state.scopes[i].get(lvalue.name)!
        state.scopes[i].set(lvalue.name, { type: oldVal.type, value: newValue })
        return
      }
    }
    // If not found, create in current scope
    state.scopes[state.scopes.length - 1].set(lvalue.name, { type: 'int', value: newValue })
  } else if (lvalue.kind === 'ArrayAccessExpr') {
    const arrayVal = evaluateExpression(state, lvalue.array)
    const indexVal = evaluateExpression(state, lvalue.index)
    const index = Math.floor(toNumber(indexVal.value))
    if (Array.isArray(arrayVal.value)) {
      if (index < 0 || index >= arrayVal.value.length) {
        throw new RuntimeError(lvalue.line, 'ARRAY_OUT_OF_BOUNDS', `Array index ${index} out of bounds (size ${arrayVal.value.length})`)
      }
      arrayVal.value[index] = newValue
    }
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

function toNumber(val: any): number {
  if (typeof val === 'number') return val
  if (typeof val === 'string') {
    const parsed = parseInt(val, 10)
    return isNaN(parsed) ? val.charCodeAt(0) : parsed
  }
  if (Array.isArray(val)) return val.length
  return 0
}

function isTruthy(val: any): boolean {
  if (typeof val === 'number') return val !== 0
  if (typeof val === 'string') return val !== '' && val !== '\0'
  if (Array.isArray(val)) return val.length > 0
  return false
}

function formatValue(val: any): string {
  if (typeof val === 'string') return `"${val}"`
  return String(val)
}

function getExprName(expr: Expression): string {
  if (expr.kind === 'Identifier') return expr.name
  if (expr.kind === 'ArrayAccessExpr' && expr.array.kind === 'Identifier') {
    return `${(expr.array as any).name}[...]`
  }
  return 'variable'
}

function buildScopeFromState(state: ExecutionState): Scope {
  const variables: Variable[] = []
  // Always get the GLOBAL scope, which is at index 0
  const scope = state.scopes[0]
  for (const [name, val] of scope) {
    variables.push({
      name,
      type: val.type as any,
      value: val.value,
      justChanged: false,
    })
  }
  return { kind: 'global', label: 'global', variables }
}

function buildCallStack(state: ExecutionState): any[] {
  return state.callStack.map(frame => ({
    functionName: frame.functionName,
    args: frame.args,
    returnLine: frame.returnLine,
    scopes: [], // Local scopes would go here in full implementation
  }))
}

function addStep(
  state: ExecutionState,
  line: number,
  eventType: string,
  description: string,
  variableName?: string
): void {
  state.stepCount++

  // Build event object with proper typing
  let event: StepEvent
  if (eventType === 'declare' || eventType === 'assign') {
    event = { type: eventType, variable: variableName || '' } as any
  } else if (eventType === 'condition') {
    // For now, conditions don't have a specific target; they evaluate a boolean
    event = { type: 'condition', result: description.includes('true') } as any
  } else if (eventType === 'call') {
    const funcMatch = description.match(/Called (\w+)\(\)/)
    event = { type: 'call', function: funcMatch ? funcMatch[1] : '' } as any
  } else if (eventType === 'return') {
    const funcMatch = description.match(/Returned from (\w+)\(\)/)
    event = { type: 'return', function: funcMatch ? funcMatch[1] : '' } as any
  } else if (eventType === 'loop-iteration') {
    event = { type: 'loop-iteration' }
  } else if (eventType === 'output') {
    const textMatch = description.match(/printf output: (.*)/)
    event = { type: 'output', text: textMatch ? textMatch[1] : description } as any
  } else if (eventType === 'program-start') {
    event = { type: 'program-start' }
  } else if (eventType === 'program-end') {
    event = { type: 'program-end' }
  } else {
    event = { type: eventType, variable: '' } as any
  }

  const step: Step = {
    index: state.steps.length,
    line,
    description,
    globals: buildScopeFromState(state),
    callStack: buildCallStack(state),
    stdout: state.stdout,
    event,
  }

  state.steps.push(step)
}
