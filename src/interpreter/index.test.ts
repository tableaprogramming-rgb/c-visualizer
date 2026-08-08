import { describe, it, expect } from 'vitest'
import { compileAndRun } from './index'

describe('interpreter::compileAndRun', () => {
  it('should return a RunResult with an empty steps array on the placeholder implementation', () => {
    const result = compileAndRun('int main() { return 0; }')
    expect(result).toHaveProperty('steps')
    expect(result.steps).toEqual([])
  })
})
