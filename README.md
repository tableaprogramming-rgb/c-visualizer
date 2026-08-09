# C Visualizer

A web-based C programming learning tool that lets students write, compile, and step through C code execution line-by-line—like a debugger optimized for learning.

**Live Demo:** [Deploy to Vercel](#deployment)

## Features

- **Interactive Code Editor** — Syntax-highlighted C editor with real-time validation
- **Step-by-Step Debugger** — Execute programs one line at a time, forward and backward
- **Variable Inspector** — Watch variable values change at each step with highlighting
- **Call Stack Visualization** — See function calls and arguments as you trace through recursion
- **Output Console** — View printf output accumulated at each step
- **Error Messages** — Compile and runtime errors with helpful messages and line numbers
- **7 Sample Programs** — Learn from bundled examples (factorial, arrays, loops, conditionals, etc.)

## Supported C Features

- **Variables & Types:** `int`, `float`, `char`, `double`, `void`
- **Operators:** Arithmetic, relational, logical, assignment, ternary
- **Control Flow:** `if/else`, `switch/case`, `for`, `while`, `do-while`
- **Functions:** Parameters, return values, recursion, function calls
- **Arrays:** 1D arrays with indexing and bounds checking
- **I/O:** `printf` with format specifiers (`%d`, `%f`, `%c`, `%s`)

## Not Supported (v1)

- stdin/scanf, pointers, structs, 2D arrays, malloc/free, file I/O

## Quick Start

### Local Development

```bash
# Install dependencies
npm install

# Start dev server (opens http://localhost:5173)
npm run dev

# Run tests
npm run test

# Build for production
npm run build
```

### Using Sample Programs

Click the **📚 Examples** button in the control bar to load bundled sample programs:
1. **Hello World** — Basic printf output
2. **Simple Arithmetic** — All operators (+, -, *, /, %)
3. **Factorial (Recursive)** — Function calls and recursion
4. **Array Sum** — Arrays and loops
5. **Grade Classifier** — If/else-if chains
6. **Menu System** — Switch/case statements
7. **Temperature Converter** — Basic calculations

## How It Works

1. **Write** C code in the editor
2. **Run** to compile and execute (generates complete trace)
3. **Step** forward/backward through execution
4. **Inspect** variables, call stack, and output at each step
5. **Play** to auto-advance through the trace

## Architecture

**Interpreter** (TypeScript, `src/interpreter/`)
- Lexer → Parser → AST → Tracer model
- Precomputed execution trace (no live interpreter state)
- Full error handling with line numbers

**Frontend** (React + TypeScript, `src/ui/`)
- CodeMirror for syntax highlighting
- React Context for state management
- Dark VS Code theme
- Fully client-side (no backend needed)

## Testing

```bash
# Run all tests (185+ tests)
npm run test

# Watch mode
npm run test:ui
```

**Test Coverage:**
- Lexer: 27 tests (tokenization, operators, literals, comments)
- Parser: 78 tests (expressions, statements, precedence)
- Tracer: 68 tests (variables, control flow, functions, arrays, errors)
- Error Handling: 10 tests (compile & runtime errors)

## Deployment

### Vercel (Recommended)

```bash
# Push to GitHub
git push origin main

# In Vercel dashboard:
# 1. Click "Add New Project"
# 2. Import c-visualizer from GitHub
# 3. Vercel auto-detects Vite
# 4. Click "Deploy"
```

**Result:** Live at `c-visualizer.vercel.app` (or custom domain)

Vercel handles:
- Automatic builds on git push
- Preview deployments for PRs
- Serverless edge functions (if needed future)
- Global CDN for fast loading

### Manual Deploy (Any Host)

```bash
# Build static files
npm run build

# Deploy `dist/` folder to any static host
# (Vercel, Netlify, GitHub Pages, S3, etc.)
```

## File Structure

```
c-visualizer/
├── src/
│   ├── interpreter/           # C interpreter (lexer, parser, tracer)
│   │   ├── lexer.ts          # Tokenization
│   │   ├── parser.ts         # Syntax analysis
│   │   ├── tracer.ts         # Execution engine
│   │   ├── types.ts          # TypeScript interfaces
│   │   └── *.test.ts         # 185+ unit tests
│   ├── ui/                    # React components
│   │   ├── components/        # CodeEditor, ControlBar, etc.
│   │   ├── context/           # TraceContext (global state)
│   │   ├── hooks/             # usePlayback, useTrace
│   │   ├── samples/           # 7 bundled programs
│   │   └── styles/            # Component CSS
│   ├── App.tsx               # Main app layout
│   └── main.tsx              # React entry point
├── vite.config.ts            # Vite configuration
├── vercel.json               # Vercel SPA rewrite rule
├── tsconfig.json             # TypeScript configuration
└── package.json              # Dependencies & scripts
```

## Development Guidelines

### Architecture Principles

- **Interpreter** is pure TypeScript, fully testable, no React dependency
- **UI** only consumes `RunResult` from interpreter, no mid-execution state
- **ESLint rule** enforces: UI can import interpreter, but not vice versa

### Adding Features

1. **New language feature?** → Update lexer, parser, tracer (with tests)
2. **New UI component?** → Add to `src/ui/components/`, use `useTrace()` hook
3. **New sample program?** → Edit `src/ui/samples/programs.ts`

### Testing

```bash
# Tests run in Node.js (fast, no jsdom overhead)
npm run test

# Watch mode
npm run test:ui

# Generate coverage report
npm run test -- --coverage
```

## Known Limitations

- **Line highlighting** in editor during step-through (complex CodeMirror decorations)
- **No breakpoints** (linear stepping only)
- **No keyboard shortcuts** (can add: Space=step, R=run, P=play)
- **Limited to Prog1 C subset** (no pointers, structs, etc.)

## Future Ideas

1. **Breakpoints** — Stop execution at specific lines
2. **Variable watches** — Pin variables to always-visible panel
3. **Memory visualization** — Show array/heap contents graphically
4. **Keyboard shortcuts** — Space to step, R to run, etc.
5. **Dark/light theme toggle** — Currently dark only
6. **Share traces** — Generate URLs to replay execution
7. **Collaborative debugging** — Real-time shared sessions

## Contributing

Contributions welcome! Areas where help is needed:

- **UI polish** — Keyboard shortcuts, animations, responsive design improvements
- **More sample programs** — String manipulation, nested loops, complex logic
- **Performance** — Large programs (1000+ lines)
- **Accessibility** — Screen reader support, keyboard navigation

## License

MIT

## Author

Eric Magallanes
- GitHub: [@tableaprogramming-rgb](https://github.com/tableaprogramming-rgb)
- Teaching: Programming 1: Fundamentals (C language learning tool)

---

**Questions or issues?** Open an issue on GitHub or reach out via email.
