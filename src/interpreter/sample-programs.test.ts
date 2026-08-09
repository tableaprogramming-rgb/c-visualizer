/**
 * Test suite to verify variable tracking in all 7 sample programs.
 */

import { describe, it, expect } from 'vitest'
import { compileAndRun } from './index'
import { samplePrograms } from '../ui/samples/programs'
import type { Step } from './types'

// Helper to find variable value at a specific step (checks globals and callstack)
function getVariableValue(step: Step, varName: string): any {
  // Check in callstack first (if in a function)
  if (step.callStack.length > 0) {
    const topFrame = step.callStack[step.callStack.length - 1]
    const vars = topFrame.scopes.flatMap(s => s.variables)
    const found = vars.find(v => v.name === varName)
    if (found) return found.value
  }
  // Fallback to globals
  const found = step.globals.variables.find(v => v.name === varName)
  if (found) return found.value
  return undefined
}

// Helper to find first step where a variable is declared/assigned
function findVariableStep(steps: Step[], varName: string, eventType: 'declare' | 'assign' = 'declare'): Step | undefined {
  return steps.find(s => s.event.type === eventType && s.event.variable === varName)
}

describe('Sample Programs - Variable Value Tracking', () => {
  // Test 1: Hello World
  it('1. Hello World - verifies program-start and output', () => {
    const prog = samplePrograms[0]
    const result = compileAndRun(prog.code)

    expect(result.error).toBeUndefined()

    // Check for program-start event
    const programStartStep = result.steps.find(s => s.event.type === 'program-start')
    expect(programStartStep).toBeDefined()

    // Check for output
    const hasOutput = result.steps.some(s => s.stdout.includes('Hello, World!'))
    expect(hasOutput).toBe(true)
  })

  // Test 2: Simple Arithmetic
  it('2. Simple Arithmetic - verifies a=10, b=3, and all arithmetic operations', () => {
    const prog = samplePrograms[1]
    const result = compileAndRun(prog.code)

    expect(result.error).toBeUndefined()

    // Find variable values after declaration
    const aStep = findVariableStep(result.steps, 'a')
    const bStep = findVariableStep(result.steps, 'b')

    expect(aStep).toBeDefined()
    expect(bStep).toBeDefined()

    if (aStep && bStep) {
      const aValue = getVariableValue(aStep, 'a')
      const bValue = getVariableValue(bStep, 'b')
      expect(aValue).toBe(10)
      expect(bValue).toBe(3)
    }

    // Verify arithmetic results in output
    const stdout = result.steps[result.steps.length - 1]?.stdout || ''
    expect(stdout).toContain('a + b = 13')
    expect(stdout).toContain('a - b = 7')
    expect(stdout).toContain('a * b = 30')
    expect(stdout).toContain('a / b = 3')
    expect(stdout).toContain('a % b = 1')
  })

  // Test 3: Factorial (Recursive)
  it('3. Factorial (Recursive) - verifies num=5, result=120, and recursive calls', () => {
    const prog = samplePrograms[2]
    const result = compileAndRun(prog.code)

    expect(result.error).toBeUndefined()

    // Check num = 5
    const numStep = findVariableStep(result.steps, 'num')
    expect(numStep).toBeDefined()
    if (numStep) {
      const numValue = getVariableValue(numStep, 'num')
      expect(numValue).toBe(5)
    }

    // Check result = 120 (declared with initialization after factorial call)
    const resultStep = findVariableStep(result.steps, 'result', 'declare')
    expect(resultStep).toBeDefined()
    if (resultStep) {
      const resultValue = getVariableValue(resultStep, 'result')
      expect(resultValue).toBe(120)
    }

    // Check for factorial calls (recursive calls)
    const factorialCalls = result.steps.filter(
      s => s.event.type === 'call' && s.event.function === 'factorial'
    )
    expect(factorialCalls.length).toBeGreaterThan(0)

    // Check for correct output
    const stdout = result.steps[result.steps.length - 1]?.stdout || ''
    expect(stdout).toContain('Factorial of 5 is 120')
  })

  // Test 4: Array Sum
  it('4. Array Sum - verifies array initialization and sum accumulation', () => {
    const prog = samplePrograms[3]
    const result = compileAndRun(prog.code)

    expect(result.error).toBeUndefined()

    // Check array initialization
    const numbersStep = findVariableStep(result.steps, 'numbers')
    expect(numbersStep).toBeDefined()
    if (numbersStep) {
      const numbersArray = getVariableValue(numbersStep, 'numbers')
      expect(numbersArray).toEqual([10, 20, 30, 40, 50])
    }

    // Check sum accumulation
    let sumValues: number[] = []
    result.steps.forEach(step => {
      if (step.event.type === 'assign' && step.event.variable === 'sum') {
        const sumVal = getVariableValue(step, 'sum')
        if (sumVal !== undefined) {
          sumValues.push(sumVal as number)
        }
      }
    })

    // Final sum should be 150 (accumulation: 0→10→30→60→100→150)
    expect(sumValues.length).toBeGreaterThan(0)
    if (sumValues.length > 0) {
      expect(sumValues[sumValues.length - 1]).toBe(150)
    }

    // Check output
    const stdout = result.steps[result.steps.length - 1]?.stdout || ''
    expect(stdout).toContain('Sum: 150')
    expect(stdout).toContain('Average: 30')
  })

  // Test 5: Grade Classifier
  it('5. Grade Classifier - verifies score=87 and correct grade (B)', () => {
    const prog = samplePrograms[4]
    const result = compileAndRun(prog.code)

    expect(result.error).toBeUndefined()

    // Check score = 87
    const scoreStep = findVariableStep(result.steps, 'score')
    expect(scoreStep).toBeDefined()
    if (scoreStep) {
      const scoreValue = getVariableValue(scoreStep, 'score')
      expect(scoreValue).toBe(87)
    }

    // Verify correct grade (B for 87)
    const stdout = result.steps[result.steps.length - 1]?.stdout || ''
    expect(stdout).toContain('Grade: B')
    expect(stdout).toContain('Score: 87')
  })

  // Test 6: Menu System
  it('6. Menu System - verifies choice=2 and case 2 execution', () => {
    const prog = samplePrograms[5]
    const result = compileAndRun(prog.code)

    expect(result.error).toBeUndefined()

    // Check choice = 2
    const choiceStep = findVariableStep(result.steps, 'choice')
    expect(choiceStep).toBeDefined()
    if (choiceStep) {
      const choiceValue = getVariableValue(choiceStep, 'choice')
      expect(choiceValue).toBe(2)
    }

    // Verify correct case (case 2 -> "Resuming game...")
    const stdout = result.steps[result.steps.length - 1]?.stdout || ''
    expect(stdout).toContain('Resuming game...')
    expect(stdout).toContain('Menu:')
  })

  // Test 7: Temperature Converter
  it('7. Temperature Converter - verifies F=98, C=36, K=309 (integer division)', () => {
    const prog = samplePrograms[6]
    const result = compileAndRun(prog.code)

    expect(result.error).toBeUndefined()

    // Check fahrenheit = 98
    const fahrenheitStep = findVariableStep(result.steps, 'fahrenheit')
    expect(fahrenheitStep).toBeDefined()
    if (fahrenheitStep) {
      const fahrenheitValue = getVariableValue(fahrenheitStep, 'fahrenheit')
      expect(fahrenheitValue).toBe(98)
    }

    // Check celsius = (98-32)*5/9 = 66*5/9 = 330/9 = 36 (integer division)
    // Note: celsius is declared with initialization, not assigned
    const celsiusStep = findVariableStep(result.steps, 'celsius', 'declare')
    expect(celsiusStep).toBeDefined()
    if (celsiusStep) {
      const celsiusValue = getVariableValue(celsiusStep, 'celsius')
      expect(celsiusValue).toBe(36)
    }

    // Check kelvin = 36 + 273 = 309
    // Note: kelvin is declared with initialization, not assigned
    const kelvinStep = findVariableStep(result.steps, 'kelvin', 'declare')
    expect(kelvinStep).toBeDefined()
    if (kelvinStep) {
      const kelvinValue = getVariableValue(kelvinStep, 'kelvin')
      expect(kelvinValue).toBe(309)
    }

    // Check output
    const stdout = result.steps[result.steps.length - 1]?.stdout || ''
    expect(stdout).toContain('Temperature Conversion')
    expect(stdout).toContain('Fahrenheit: 98')
    expect(stdout).toContain('Celsius: 36')
    expect(stdout).toContain('Kelvin: 309')
  })
})
