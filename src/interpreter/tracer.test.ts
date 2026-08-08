import { describe, it, expect } from 'vitest'
import { compileAndRun } from './index'

describe('Tracer - Straight-Line Programs', () => {
  describe('variable declarations and assignments', () => {
    it('should trace simple variable declaration', () => {
      const source = `
        void main() {
          int x;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      expect(result.steps.length).toBeGreaterThan(0)
      // Should have: program-start, declare x, program-end
      expect(result.steps.some(s => s.event.type === 'declare')).toBe(true)
    })

    it('should trace variable initialization', () => {
      const source = `
        void main() {
          int x = 42;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      const declStep = result.steps.find(s => s.event.type === 'declare')
      expect(declStep).toBeDefined()
      expect(declStep?.description).toContain('42')
    })

    it('should trace assignment', () => {
      const source = `
        void main() {
          int x;
          x = 5;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      const assignStep = result.steps.find(s => s.event.type === 'assign')
      expect(assignStep).toBeDefined()
    })

    it('should track variable value changes', () => {
      const source = `
        void main() {
          int x = 1;
          x = 2;
          x = 3;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      expect(result.steps.length).toBeGreaterThan(0)
    })

    it('should handle multiple variable declarations', () => {
      const source = `
        void main() {
          int x = 1, y = 2, z = 3;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      const declSteps = result.steps.filter(s => s.event.type === 'declare')
      expect(declSteps.length).toBe(3)
    })
  })

  describe('expressions and operations', () => {
    it('should evaluate arithmetic expressions', () => {
      const source = `
        void main() {
          int x = 2 + 3;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      const declStep = result.steps.find(s => s.event.type === 'declare')
      expect(declStep?.description).toContain('5')
    })

    it('should handle operator precedence', () => {
      const source = `
        void main() {
          int x = 2 + 3 * 4;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      const declStep = result.steps.find(s => s.event.type === 'declare')
      expect(declStep?.description).toContain('14')
    })

    it('should evaluate comparison operators', () => {
      const source = `
        void main() {
          int x = 5 > 3;
          int y = 5 == 5;
          int z = 5 < 3;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      expect(result.steps.filter(s => s.event.type === 'declare').length).toBe(3)
    })

    it('should handle division by zero', () => {
      const source = `
        void main() {
          int x = 5 / 0;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeDefined()
      expect(result.error?.code).toBe('DIVISION_BY_ZERO')
    })

    it('should support increment/decrement', () => {
      const source = `
        void main() {
          int x = 5;
          x++;
          ++x;
          x--;
          --x;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
    })

    it('should support compound assignments', () => {
      const source = `
        void main() {
          int x = 10;
          x += 5;
          x -= 3;
          x *= 2;
          x /= 4;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
    })
  })

  describe('arrays', () => {
    it('should declare array', () => {
      const source = `
        void main() {
          int arr[5];
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
    })

    it('should initialize array', () => {
      const source = `
        void main() {
          int arr[3] = {1, 2, 3};
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
    })

    it('should access array elements', () => {
      const source = `
        void main() {
          int arr[3] = {10, 20, 30};
          int x = arr[0];
          int y = arr[1];
          int z = arr[2];
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      const declSteps = result.steps.filter(s => s.event.type === 'declare')
      expect(declSteps.some(s => s.description.includes('10'))).toBe(true)
      expect(declSteps.some(s => s.description.includes('20'))).toBe(true)
      expect(declSteps.some(s => s.description.includes('30'))).toBe(true)
    })

    it('should detect array out of bounds', () => {
      const source = `
        void main() {
          int arr[3] = {1, 2, 3};
          int x = arr[5];
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeDefined()
      expect(result.error?.code).toBe('ARRAY_OUT_OF_BOUNDS')
    })
  })

  describe('printf output', () => {
    it('should output integers with printf', () => {
      const source = `
        void main() {
          int x = 42;
          printf("x = %d\\n", x);
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      expect(result.steps.some(s => s.event.type === 'output')).toBe(true)
      expect(result.steps.some(s => s.stdout.includes('42'))).toBe(true)
    })

    it('should accumulate printf output', () => {
      const source = `
        void main() {
          printf("Hello ");
          printf("World");
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      const finalStep = result.steps[result.steps.length - 2]
      expect(finalStep.stdout).toBe('Hello World')
    })

    it('should format multiple format specifiers', () => {
      const source = `
        void main() {
          int x = 10;
          float y = 3.14;
          char c = 'A';
          printf("%d %f %c\\n", x, y, c);
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
    })

    it('should handle escape sequences', () => {
      const source = `
        void main() {
          printf("line1\\nline2");
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      expect(result.steps.some(s => s.stdout.includes('\n'))).toBe(true)
    })
  })

  describe('types and casting', () => {
    it('should handle different types', () => {
      const source = `
        void main() {
          int i = 42;
          float f = 3.14;
          char c = 'X';
          double d = 2.71;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
    })

    it('should perform casts', () => {
      const source = `
        void main() {
          int x = (int) 3.14;
          float y = (float) 42;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
    })
  })

  describe('error handling', () => {
    it('should report undefined variables', () => {
      const source = `
        void main() {
          printf("%d", undefined_var);
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeDefined()
      expect(result.error?.code).toBe('UNDEFINED_VARIABLE')
    })

    it('should handle missing main function', () => {
      const source = `
        void foo() {
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeDefined()
      expect(result.error?.code).toBe('UNDEFINED_FUNCTION')
    })

    it('should report syntax errors', () => {
      const source = `
        void main() {
          int x = 5
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeDefined()
      expect(result.error?.kind).toBe('CompileError')
    })
  })

  describe('complex straight-line programs', () => {
    it('should execute complete calculator program', () => {
      const source = `
        void main() {
          int a = 10;
          int b = 20;
          int sum = a + b;
          int product = a * b;
          printf("sum = %d\\n", sum);
          printf("product = %d\\n", product);
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      expect(result.steps.length).toBeGreaterThan(0)
      expect(result.steps.some(s => s.stdout.includes('30'))).toBe(true)
      expect(result.steps.some(s => s.stdout.includes('200'))).toBe(true)
    })

    it('should handle nested blocks', () => {
      const source = `
        void main() {
          int x = 1;
          {
            int y = 2;
            int z = x + y;
          }
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
    })

    it('should accumulate steps correctly', () => {
      const source = `
        void main() {
          int x = 1;
          x = 2;
          x = 3;
          x = 4;
          x = 5;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      // Should have: program-start, declare, assign, assign, assign, assign, assign, program-end
      expect(result.steps.filter(s => s.event.type === 'declare').length).toBe(1)
      expect(result.steps.filter(s => s.event.type === 'assign').length).toBeGreaterThanOrEqual(4)
    })

    it('should preserve order of operations', () => {
      const source = `
        void main() {
          int x = 5;
          int y = x + 3;
          int z = x + y;
          printf("%d", z);
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
      // z should be 13 (5 + (5 + 3))
      expect(result.steps.some(s => s.stdout.includes('13'))).toBe(true)
    })
  })

  describe('scope and variable lifetime', () => {
    it('should handle variables in different scopes', () => {
      const source = `
        void main() {
          int x = 1;
          {
            int y = 2;
          }
          x = 3;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
    })

    it('should track globals and locals', () => {
      const source = `
        void main() {
          int global_x = 100;
          {
            int local_y = 50;
          }
          int global_z = global_x + 10;
        }
      `
      const result = compileAndRun(source)
      expect(result.error).toBeUndefined()
    })
  })
})
