# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Quick Commands

```bash
npm run dev          # Start Vite dev server on http://localhost:5173
npm run build        # Build for production (dist/ folder)
npm run test         # Run all tests once (185+ tests)
npm run test:ui      # Watch mode with UI
npm lint             # ESLint check
npm run preview      # Preview production build locally
```

**Single test file:**
```bash
npm run test -- src/interpreter/lexer.test.ts
```

**Single test by name:**
```bash
npm run test -- -t "should tokenize"
```

## Architecture

### Core Principle: Interpreter ↔ UI Separation

The codebase is split into two independent layers with a strict boundary enforced by ESLint:

**`src/interpreter/`** — Pure TypeScript C interpreter
- **No React dependency, fully testable**
- **Lexer** (`lexer.ts`): Single-pass tokenization → `Token[]`
- **Parser** (`parser.ts`): Recursive descent parser → `Program` (AST)
- **Tracer** (`tracer.ts`): Tree-walking interpreter → `Step[]` (precomputed execution trace)
- **Error handling**: Typed `CompileError` and `RuntimeError` classes with line numbers and error codes
- **Execution model**: Programs run once to completion (or step cap 5000), producing full trace for UI playback

**`src/ui/`** — React frontend
- **Consumes only `RunResult` from interpreter** (no mid-execution state)
- **TraceContext** (`context/TraceContext.tsx`): Global state management (source, trace, step index, playback)
- **Components**: CodeEditor, ControlBar, StepScrubber, VariablesPanel, CallStackPanel, OutputConsole, ErrorBanner
- **usePlayback hook**: Auto-advances steps at 500ms intervals
- All components read-only from context; no prop drilling

**ESLint Boundary Rule**: `ui/**` can import `interpreter/**`, but never vice versa. Enforced in `.eslintrc.cjs`.

### Data Flow

```
User writes code → Editor (controlled component)
   ↓
Click "Run" → compileAndRun(source)
   ↓
Lexer → Parser → Tracer (all in interpreter/)
   ↓
RunResult { steps: Step[], error?, truncated? }
   ↓
UI displays trace, users step forward/backward
   ↓
Each Step contains: line, description, variables, callStack, stdout, event
```

## Key Implementation Details

### Execution State

The `ExecutionState` interface (in `tracer.ts`) is the core of execution:
- `scopes: Map<string, Value>[]` — Stack of variable scopes (one per function call, one per block)
- `callStack: Frame[]` — Function call frames with args and return line numbers
- `stdout: string` — Accumulated printf output
- `steps: Step[]` — Execution trace (what UI displays)
- `shouldReturn, shouldBreak, shouldContinue` — Control flow flags (reset after function calls)

### Value Representation

Variables stored as:
```typescript
interface Value {
  type: CType  // 'int' | 'float' | 'char' | 'double' | 'void'
  value: number | string | (number | string)[]  // Scalar or array
}
```

Coercion rules: `toNumber()` converts string → int (via parseInt or charCode), arrays → length.

### Step Structure

Each step captures a "meaningful event" (not sub-expressions):
- Variable declaration/assignment
- Condition evaluation
- Function call/return
- Loop iteration
- printf output

This keeps traces concise and focused on learning (students see state changes, not internal reductions).

### Error Handling

Two error paths:

**Compile-time** (lexer/parser):
- Parser throws `ParseError` → caught in `index.ts` → converted to `CompileError`
- Includes line, column, message, hint

**Runtime** (tracer):
- Explicit checks before risky operations (division by zero, array bounds, undefined variables/functions)
- Throws `RuntimeError` with specific `ErrorCode` (DIVISION_BY_ZERO, ARRAY_OUT_OF_BOUNDS, etc.)
- Partial trace returned even on error (students can scrub to crash point)

## Testing Strategy

**Vitest in Node.js** (not jsdom) for speed. Colocated tests (`*.test.ts` next to implementation).

**Interpreter tests** (~185 tests total):
- **Lexer** (27 tests): Token types, escaping, comments, operators
- **Parser** (78 tests): Expression precedence, statement parsing, function declarations
- **Tracer** (68 tests): Variables, control flow, functions, arrays, error cases, output

**Test fixtures** live in test files for simplicity; no separate fixture files needed.

**Key tracer test patterns**:
```typescript
const result = compileAndRun(source)
expect(result.error).toBeUndefined()
expect(result.steps.some(s => s.stdout.includes('expected value'))).toBe(true)
expect(result.steps.some(s => s.description.includes('variable name'))).toBe(true)
```

## Important Files

| File | Purpose |
|------|---------|
| `src/interpreter/index.ts` | Public API: `compileAndRun(source)` → `RunResult` |
| `src/interpreter/types.ts` | Shared types: `Step`, `Variable`, `RunResult`, etc. |
| `src/interpreter/ast.ts` | AST node definitions (Expression, Statement, Program) |
| `src/ui/context/TraceContext.tsx` | Global state (source, trace, step index, playback) |
| `src/App.tsx` | Main layout: editor + inspector panels |
| `vercel.json` | SPA rewrite rule (all routes → index.html) |
| `README.md` | User-facing docs with deployment & usage guide |

## Common Tasks

### Add a new operator (e.g., `**` for exponentiation)

1. **Lexer**: Add token type `POW` in `tokens.ts`
2. **Parser**: Add to binary operator precedence in `parser.ts`
3. **Tracer**: Add case in `evaluateBinaryExpr()` in `tracer.ts`
4. **Tests**: Add to `tracer.test.ts` with expected results

### Add a new language feature (e.g., ternary operator)

1. **Lexer**: Tokenize any new keywords/symbols
2. **Parser**: Parse into AST node (e.g., `TernaryExpr`)
3. **Tracer**: Implement evaluation logic
4. **Tests**: Write comprehensive tests in `tracer.test.ts`
5. **Samples**: Add example to `src/ui/samples/programs.ts` if user-facing

### Add a new UI component (e.g., breakpoints panel)

1. Create component in `src/ui/components/NewComponent.tsx`
2. Import `useTrace()` hook to access global state
3. Add CSS in `src/ui/styles/NewComponent.css`
4. Import and add to layout in `App.tsx`
5. **Never** have component modify interpreter code

## Language Support & Limitations

**Supported** (v1):
- Types: int, float, char, double, void
- Operators: arithmetic, relational, logical, assignment, ternary, postfix increment/decrement
- Control flow: if/else, switch/case with fall-through, for, while, do-while, break, continue, return
- Functions: parameters, return values, recursion, mutual recursion
- Arrays: 1D arrays, initialization, indexing, bounds checking
- I/O: printf with %d, %f, %c, %s format specifiers and \n, \t escapes

**Not supported** (by design for Prog1):
- stdin/scanf, pointers, structs, 2D arrays, malloc/free, file I/O, preprocessor directives (except #include for comment)

## Performance Notes

- **Step cap**: 5000 steps to prevent infinite loops; gracefully truncates with `truncated: true`
- **Trace size**: Typical program (20-50 lines) produces 50-200 steps; typical step ~1KB serialized
- **Build size**: ~704 KB JS (226 KB gzipped) includes React + CodeMirror + entire interpreter
- **Tests**: Full suite runs in <300ms (Node.js, no jsdom overhead)

## Deployment

**Vercel** auto-detects Vite when imported from GitHub:
- Build: `npm run build` (output: `dist/`)
- Output: `dist/`
- Environment: None needed
- SPA routing: Already configured in `vercel.json`

Every `git push main` triggers auto-deploy.

## Git Workflow

Commits should reference milestone number (e.g., "Milestone 5: Functions & Call Stack"). All 12 milestones documented in commit history from project start. Tests and build verified before each commit.
