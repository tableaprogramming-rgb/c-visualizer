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

## Execution Trace Model (Core to Understanding This Tool)

**This tool does NOT use a pausable/resumable interpreter.** Instead:

1. **Compile-and-run-to-completion**: `compileAndRun(source)` runs the entire program once
2. **Produces full trace**: Returns `RunResult { steps: Step[], error?, truncated? }` where `steps` is the entire execution history
3. **UI scrubs through it**: Components read `steps[currentStepIndex]` to display the state at that step
4. **Step backward is free**: No unwinding logic needed; just decrement `currentStepIndex`

**Why this design?**
- Simpler than managing pausable state (no nested scope rollback on return)
- Step-backward works trivially
- Easier to test (pure function: source → trace)
- Natural fit for educational use (students see full "story" of execution)

**Implications**:
- Infinite loops are guarded by `STEP_CAP = 5000` (produces truncated trace + error)
- Memory usage grows with trace size (typical 20-line program = 50–200 steps = <1MB)
- Each `Step` contains complete state snapshot (variables, callStack, stdout) — intentional, keeps UI simple

## UI/UX Implementation Patterns

### Line Highlighting (Execution Indicator)

The current execution line is highlighted in the CodeEditor using CodeMirror 6's StateField/StateEffect system:

**Pattern**:
- `StateEffect.define<number | null>()` creates an effect that can be dispatched to update decorations
- `StateField.define()` creates a stateful field that transforms effects into `Decoration.line()` ranges
- `useEffect(() => { editorViewRef.current.dispatch({ effects: setCurrentLineEffect.of(lineNum) }) }, [currentLine])` triggers updates reactively
- **Key insight**: CodeMirror's decoration system handles inline styles reliably; CSS class-based decorations don't work as expected

**Line numbering**: Both the tracer (lexer) and CodeMirror use 1-indexed line numbers. When getting a line from `Step.line`, pass it directly to `tr.state.doc.line(lineNum)` with no offset. The tracer's line numbers correspond exactly to CodeMirror's.

**CSS Variables Strategy**:
- Define theme colors as CSS custom properties in `.editor-input { --cm-highlight-bg: ... }`
- Reference via `var()` in inline styles: `style: 'background-color: var(--cm-highlight-bg)'`
- This keeps theming maintainable without touching TypeScript
- All CSS in `CodeEditor.css` is actively used (no dead code)

**Don't**:
- Use `Decoration.line({ class: 'my-class' })` — CodeMirror won't reliably apply external CSS
- Hard-code colors in TypeScript — use CSS variables instead
- Forget to store the `EditorView` ref via `onUpdate` callback — it's how you dispatch effects

### React Hooks in CodeMirror Components

**Critical rule**: All `useCallback`, `useMemo`, and `useEffect` hooks must be called **before** any conditional early returns:

```typescript
export function Component() {
  const { data } = useContext()
  
  // ✅ All hooks FIRST
  const handleClick = useCallback(() => { ... }, [data])
  const derived = useMemo(() => compute(data), [data])
  
  // ✅ THEN conditional logic
  if (!data) return null
  
  return <div />
}
```

Breaking this causes: `Error: change in order of Hooks called` at runtime.

### Component Responsibilities

**CodeEditor.tsx**:
- Manages CodeMirror instance and decoration state
- Reads `currentStepIndex` from context to calculate highlighted line
- **Read-only** from context; never calls `setSource` in response to trace playback
- Source editing disabled (`readOnly={hasTrace}`) once execution starts

**StepScrubber.tsx**:
- UI for stepping forward/backward through trace
- Bounds-checks via `Math.min/max` to prevent out-of-bounds indices
- Calculates `maxStep` before callbacks that depend on it

**VariablesPanel, CallStackPanel, OutputConsole**:
- Pure presentation: read `step = steps[currentStepIndex]`, render data
- **Never** modify state or interpreter
- Use `Variable.justChanged` to highlight newly-updated variables

**ControlBar.tsx**:
- Run button: calls `compileAndRun(source)`, stores result in context
- Reset button: clears trace, enables editing again
- Play/Pause: manages `isPlaying` state (auto-advances steps via `usePlayback` hook)

## Debugging Patterns for AI Agents

### Testing Interpreter Changes

Always verify interpreter behavior with `npm run test`:
- Lexer changes: test tokenization edge cases (operators, comments, escaping)
- Parser changes: test precedence and AST structure
- Tracer changes: test step count, variable values, error codes with `compileAndRun(source)`

```bash
# Test single file
npm run test -- src/interpreter/tracer.test.ts

# Test single case
npm run test -- -t "should handle recursion"

# Watch mode
npm run test:ui
```

### Testing UI Changes

1. **Manual browser test**: `npm run dev`, write code, click Run, step through trace
2. **Verify**: Highlighted line moves, variables update, output displays correctly
3. **Regression check**: Existing samples still work (hello world, recursion, loops)

### Common Pitfalls

| Issue | Cause | Fix |
|-------|-------|-----|
| "Hooks called in wrong order" | Early return before `useCallback` | Move all hooks before conditionals |
| Line highlight not showing | CSS class instead of inline style | Use `Decoration.line({ attributes: { style: '...' } })` |
| Editor stays read-only after Reset | `hasTrace` not updated | Verify `setRunResult(null)` in Reset handler |
| Step counter out of sync | Mismatch between `currentStepIndex` and trace length | Check bounds in `StepScrubber.tsx` |
| Variable values appear to jump | Different step indexing (0-based vs 1-based) | Check `Step.line` calculation in tracer |
| Theme colors don't apply | Hard-coded colors in inline styles | Use CSS variables: `var(--cm-highlight-bg)` |

## State Management

**Single source of truth**: `TraceContext`
- `source`: Current code in editor
- `runResult`: Latest execution result (contains full `steps` array)
- `currentStepIndex`: Which step is currently displayed (0 to `steps.length - 1`)
- `isPlaying`: Auto-advance enabled
- `hasTrace`: Computed as `runResult !== null && runResult.steps.length > 0`

**Update pattern**:
1. User action → call context setter
2. Context updates → all components re-render if subscribed
3. Dependent effects trigger (e.g., highlight decoration update)
4. UI reflects new state

No prop drilling; all components read from context directly via `useTrace()`.

## Git Workflow

Commits should reference milestone number (e.g., "Milestone 5: Functions & Call Stack"). All 12 milestones documented in commit history from project start. Tests and build verified before each commit.

When making UI/UX changes:
- Small, focused commits (one feature or fix per commit)
- Test visually in browser before committing
- Ensure all tests still pass: `npm run test` + `npm run lint`
- Push to trigger Vercel auto-deploy

## Quick Reference: Code Patterns

### Using the Trace Context in a Component

```typescript
import { useTrace } from '../context/TraceContext'

export function MyPanel() {
  const { source, runResult, currentStepIndex, hasTrace } = useTrace()
  
  if (!hasTrace) return null
  
  const step = runResult!.steps[currentStepIndex]
  return <div>{step.description}</div>
}
```

### Adding a CodeMirror Decoration

```typescript
import { StateEffect, StateField, EditorView, Decoration } from '@codemirror/view'

const setEffectName = StateEffect.define<number | null>()

const fieldName = StateField.define({
  create: () => RangeSet.empty,
  update(ranges, tr) {
    for (const e of tr.effects) {
      if (e.is(setEffectName)) {
        const lineNum = e.value
        if (!lineNum) return RangeSet.empty
        const line = tr.state.doc.line(lineNum + 1)
        if (!line) return RangeSet.empty
        return RangeSet.of(
          Decoration.line({
            attributes: { style: 'your-style-here' }
          }).range(line.from)
        )
      }
    }
    return ranges
  },
  provide: (f) => EditorView.decorations.from(f)
})

// In component:
useEffect(() => {
  if (editorViewRef.current) {
    editorViewRef.current.dispatch({
      effects: setEffectName.of(value)
    })
  }
}, [value])
```

### Testing Interpreter Behavior

```typescript
import { compileAndRun } from '../interpreter'

test('should handle variable assignment', () => {
  const result = compileAndRun(`
    void main() {
      int x = 5;
      x = 10;
    }
  `)
  
  expect(result.error).toBeUndefined()
  expect(result.steps).toContainEqual(
    expect.objectContaining({ description: expect.stringContaining('x') })
  )
})
```

### Adding CSS Variables for Theming

```css
.my-component {
  --my-color: #ffc107;
  --my-opacity: 0.25;
}

/* Reference in TypeScript inline styles: */
style: 'background-color: var(--my-color)'
```

## Project Status & Metrics

- **Milestones**: 12 total, all architecture/core interpreter milestones complete
- **Tests**: 185+ tests (Vitest), all passing
- **Code size**: ~704 KB JS (226 KB gzipped)
- **Build time**: ~3–4 seconds
- **Deployment**: Vercel, auto-deploy on `git push main`
- **Last major feature**: Line highlighting for execution indicator (2026-02-XX)
