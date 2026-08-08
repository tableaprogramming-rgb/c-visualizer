import { describe, it, expect } from 'vitest'
import { compileAndRun } from './index'

describe('interpreter::compileAndRun', () => {
  it('should compile and execute a simple program', () => {
    const result = compileAndRun('void main() { int x = 5; }')
    expect(result).toHaveProperty('steps')
    expect(result.steps.length).toBeGreaterThan(0)
    expect(result.error).toBeUndefined()
  })

  it('should report compilation errors', () => {
    const result = compileAndRun('void main() { int x = 5 }')
    expect(result.error).toBeDefined()
    expect(result.error?.kind).toBe('CompileError')
  })

  it('should report runtime errors', () => {
    const result = compileAndRun('void main() { int x = 5 / 0; }')
    expect(result.error).toBeDefined()
    expect(result.error?.kind).toBe('RuntimeError')
  })
})
