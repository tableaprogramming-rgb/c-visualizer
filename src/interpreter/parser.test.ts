import { describe, it, expect } from 'vitest'
import { lex } from './lexer'
import { parse } from './parser'
import type { Expression } from './ast'

describe('Parser - Expressions', () => {
  function parseExpr(source: string): Expression {
    const tokens = lex(source)
    return parse(tokens)
  }

  describe('literals', () => {
    it('should parse integer literals', () => {
      const expr = parseExpr('42')
      expect(expr).toMatchObject({ kind: 'IntLiteral', value: 42 })
    })

    it('should parse float literals', () => {
      const expr = parseExpr('3.14')
      expect(expr).toMatchObject({ kind: 'FloatLiteral', value: 3.14 })
    })

    it('should parse character literals', () => {
      const expr = parseExpr("'a'")
      expect(expr).toMatchObject({ kind: 'CharLiteral', value: 'a'.charCodeAt(0) })
    })

    it('should parse string literals', () => {
      const expr = parseExpr('"hello"')
      expect(expr).toMatchObject({ kind: 'StringLiteral', value: 'hello' })
    })

    it('should parse zero', () => {
      const expr = parseExpr('0')
      expect(expr).toMatchObject({ kind: 'IntLiteral', value: 0 })
    })

    it('should parse negative numbers as unary minus', () => {
      const expr = parseExpr('-5')
      expect(expr).toMatchObject({ kind: 'UnaryExpr', operator: '-', isPrefix: true })
    })
  })

  describe('identifiers', () => {
    it('should parse simple identifiers', () => {
      const expr = parseExpr('x')
      expect(expr).toMatchObject({ kind: 'Identifier', name: 'x' })
    })

    it('should parse identifiers with underscores', () => {
      const expr = parseExpr('_private')
      expect(expr).toMatchObject({ kind: 'Identifier', name: '_private' })
    })

    it('should parse identifiers with numbers', () => {
      const expr = parseExpr('var123')
      expect(expr).toMatchObject({ kind: 'Identifier', name: 'var123' })
    })
  })

  describe('binary operators - precedence', () => {
    it('should parse addition and subtraction (left-associative)', () => {
      const expr = parseExpr('1 + 2 + 3')
      expect(expr).toMatchObject({
        kind: 'BinaryExpr',
        operator: '+',
        left: { kind: 'BinaryExpr', operator: '+' },
        right: { kind: 'IntLiteral', value: 3 },
      })
    })

    it('should parse multiplication before addition', () => {
      const expr = parseExpr('2 + 3 * 4')
      expect(expr).toMatchObject({
        kind: 'BinaryExpr',
        operator: '+',
        left: { kind: 'IntLiteral', value: 2 },
        right: { kind: 'BinaryExpr', operator: '*', left: { kind: 'IntLiteral', value: 3 } },
      })
    })

    it('should parse correct precedence: * > + > ==', () => {
      const expr = parseExpr('1 + 2 * 3 == 7')
      // This should parse as: ((1 + (2 * 3)) == 7)
      expect(expr).toMatchObject({
        kind: 'BinaryExpr',
        operator: '==',
        left: { kind: 'BinaryExpr', operator: '+' },
        right: { kind: 'IntLiteral', value: 7 },
      })
      const addExpr = (expr as any).left
      expect(addExpr.right).toMatchObject({
        kind: 'BinaryExpr',
        operator: '*',
        left: { kind: 'IntLiteral', value: 2 },
        right: { kind: 'IntLiteral', value: 3 },
      })
    })

    it('should parse modulo at same precedence as multiplication', () => {
      const expr = parseExpr('10 % 3 + 1')
      // This should parse as: ((10 % 3) + 1)
      expect(expr).toMatchObject({
        kind: 'BinaryExpr',
        operator: '+',
        left: { kind: 'BinaryExpr', operator: '%' },
      })
    })

    it('should parse logical AND before logical OR', () => {
      const expr = parseExpr('x && y || z')
      // This should parse as: ((x && y) || z)
      expect(expr).toMatchObject({
        kind: 'BinaryExpr',
        operator: '||',
        left: { kind: 'BinaryExpr', operator: '&&' },
      })
    })

    it('should parse comparison before logical AND', () => {
      const expr = parseExpr('a < b && c > d')
      // This should parse as: ((a < b) && (c > d))
      expect(expr).toMatchObject({
        kind: 'BinaryExpr',
        operator: '&&',
        left: { kind: 'BinaryExpr', operator: '<' },
        right: { kind: 'BinaryExpr', operator: '>' },
      })
    })
  })

  describe('unary operators', () => {
    it('should parse unary negation', () => {
      const expr = parseExpr('-x')
      expect(expr).toMatchObject({ kind: 'UnaryExpr', operator: '-', isPrefix: true })
    })

    it('should parse logical NOT', () => {
      const expr = parseExpr('!flag')
      expect(expr).toMatchObject({ kind: 'UnaryExpr', operator: '!', isPrefix: true })
    })

    it('should parse prefix increment', () => {
      const expr = parseExpr('++x')
      expect(expr).toMatchObject({ kind: 'UnaryExpr', operator: '++', isPrefix: true })
    })

    it('should parse prefix decrement', () => {
      const expr = parseExpr('--x')
      expect(expr).toMatchObject({ kind: 'UnaryExpr', operator: '--', isPrefix: true })
    })

    it('should handle double negation', () => {
      const expr = parseExpr('--x')
      // Note: this is prefix--, not double negation. Double negation would be -(-x)
      expect(expr).toMatchObject({ kind: 'UnaryExpr', operator: '--', isPrefix: true })
    })

    it('should handle true double negation with parentheses', () => {
      const expr = parseExpr('-(-5)')
      expect(expr).toMatchObject({
        kind: 'UnaryExpr',
        operator: '-',
        operand: { kind: 'UnaryExpr', operator: '-' },
      })
    })
  })

  describe('postfix operators', () => {
    it('should parse postfix increment', () => {
      const expr = parseExpr('x++')
      expect(expr).toMatchObject({ kind: 'PostfixExpr', operator: '++' })
    })

    it('should parse postfix decrement', () => {
      const expr = parseExpr('x--')
      expect(expr).toMatchObject({ kind: 'PostfixExpr', operator: '--' })
    })

    it('should not confuse postfix and prefix operators', () => {
      const exprPrefix = parseExpr('++x')
      const exprPostfix = parseExpr('x++')
      expect(exprPrefix).toMatchObject({ kind: 'UnaryExpr', isPrefix: true })
      expect(exprPostfix).toMatchObject({ kind: 'PostfixExpr' })
    })
  })

  describe('function calls', () => {
    it('should parse function call with no arguments', () => {
      const expr = parseExpr('func()')
      expect(expr).toMatchObject({
        kind: 'CallExpr',
        callee: { kind: 'Identifier', name: 'func' },
        args: [],
      })
    })

    it('should parse function call with one argument', () => {
      const expr = parseExpr('func(42)')
      expect(expr).toMatchObject({
        kind: 'CallExpr',
        callee: { kind: 'Identifier', name: 'func' },
        args: [{ kind: 'IntLiteral', value: 42 }],
      })
    })

    it('should parse function call with multiple arguments', () => {
      const expr = parseExpr('add(1, 2, 3)')
      expect(expr).toMatchObject({
        kind: 'CallExpr',
        args: [
          { kind: 'IntLiteral', value: 1 },
          { kind: 'IntLiteral', value: 2 },
          { kind: 'IntLiteral', value: 3 },
        ],
      })
    })

    it('should parse nested function calls', () => {
      const expr = parseExpr('outer(inner(5))')
      expect(expr).toMatchObject({
        kind: 'CallExpr',
        callee: { name: 'outer' },
        args: [{ kind: 'CallExpr', callee: { name: 'inner' } }],
      })
    })
  })

  describe('array access', () => {
    it('should parse simple array access', () => {
      const expr = parseExpr('arr[0]')
      expect(expr).toMatchObject({
        kind: 'ArrayAccessExpr',
        array: { kind: 'Identifier', name: 'arr' },
        index: { kind: 'IntLiteral', value: 0 },
      })
    })

    it('should parse array access with identifier index', () => {
      const expr = parseExpr('arr[i]')
      expect(expr).toMatchObject({
        kind: 'ArrayAccessExpr',
        index: { kind: 'Identifier', name: 'i' },
      })
    })

    it('should parse nested array access', () => {
      const expr = parseExpr('arr[i + 1]')
      expect(expr).toMatchObject({
        kind: 'ArrayAccessExpr',
        index: { kind: 'BinaryExpr', operator: '+' },
      })
    })

    it('should parse chained array access', () => {
      const expr = parseExpr('matrix[i][j]')
      expect(expr).toMatchObject({
        kind: 'ArrayAccessExpr',
        array: { kind: 'ArrayAccessExpr' },
      })
    })
  })

  describe('parenthesized expressions', () => {
    it('should parse parenthesized literals', () => {
      const expr = parseExpr('(42)')
      expect(expr).toMatchObject({ kind: 'IntLiteral', value: 42 })
    })

    it('should use parentheses to override precedence', () => {
      const expr = parseExpr('(1 + 2) * 3')
      expect(expr).toMatchObject({
        kind: 'BinaryExpr',
        operator: '*',
        left: { kind: 'BinaryExpr', operator: '+' },
      })
    })
  })

  describe('cast expressions', () => {
    it('should parse simple casts', () => {
      const expr = parseExpr('(int) 3.14')
      expect(expr).toMatchObject({
        kind: 'CastExpr',
        targetType: 'int',
        operand: { kind: 'FloatLiteral' },
      })
    })

    it('should parse casts to different types', () => {
      const exprFloat = parseExpr('(float) x')
      const exprChar = parseExpr('(char) 65')
      const exprDouble = parseExpr('(double) y')
      expect(exprFloat).toMatchObject({ kind: 'CastExpr', targetType: 'float' })
      expect(exprChar).toMatchObject({ kind: 'CastExpr', targetType: 'char' })
      expect(exprDouble).toMatchObject({ kind: 'CastExpr', targetType: 'double' })
    })

    it('should parse casts with higher precedence than binary operators', () => {
      const expr = parseExpr('(int) 3.14 + 1')
      // Should parse as: ((int) 3.14) + 1, not (int) (3.14 + 1)
      expect(expr).toMatchObject({
        kind: 'BinaryExpr',
        operator: '+',
        left: { kind: 'CastExpr' },
        right: { kind: 'IntLiteral', value: 1 },
      })
    })
  })

  describe('ternary operator', () => {
    it('should parse ternary expressions', () => {
      const expr = parseExpr('x > 0 ? 1 : -1')
      expect(expr).toMatchObject({
        kind: 'TernaryExpr',
        condition: { kind: 'BinaryExpr', operator: '>' },
        consequent: { kind: 'IntLiteral', value: 1 },
        alternate: { kind: 'UnaryExpr', operator: '-' },
      })
    })

    it('should right-associate ternary operators', () => {
      const expr = parseExpr('a ? b : c ? d : e')
      // Should parse as: a ? b : (c ? d : e)
      expect(expr).toMatchObject({
        kind: 'TernaryExpr',
        condition: { kind: 'Identifier', name: 'a' },
        consequent: { kind: 'Identifier', name: 'b' },
        alternate: { kind: 'TernaryExpr' },
      })
    })
  })

  describe('complex expressions', () => {
    it('should parse expression with mixed operators', () => {
      const expr = parseExpr('2 + 3 * 4 == 14 && x < y')
      expect(expr).toMatchObject({ kind: 'BinaryExpr', operator: '&&' })
    })

    it('should parse expression with function calls and array access', () => {
      const expr = parseExpr('func(arr[i++], x * 2)')
      expect(expr).toMatchObject({
        kind: 'CallExpr',
        args: [
          { kind: 'ArrayAccessExpr', array: { kind: 'Identifier', name: 'arr' }, index: { kind: 'PostfixExpr' } },
          { kind: 'BinaryExpr', operator: '*' },
        ],
      })
    })

    it('should parse complex real-world expression', () => {
      const expr = parseExpr('(arr[i] + 5) * (!flag && x > y ? 1 : 0)')
      expect(expr).toMatchObject({ kind: 'BinaryExpr', operator: '*' })
    })
  })

  describe('error handling', () => {
    it('should reject extra tokens after expression', () => {
      expect(() => parseExpr('42 extra')).toThrow()
    })

    it('should reject unmatched opening parenthesis', () => {
      expect(() => parseExpr('(42')).toThrow()
    })

    it('should reject unmatched closing parenthesis', () => {
      expect(() => parseExpr('42)')).toThrow()
    })

    it('should reject function call on non-identifier', () => {
      expect(() => parseExpr('5()')).toThrow()
    })
  })

  describe('edge cases', () => {
    it('should parse single character identifier', () => {
      const expr = parseExpr('x')
      expect(expr).toMatchObject({ kind: 'Identifier', name: 'x' })
    })

    it('should parse expression with consecutive unary operators', () => {
      const expr = parseExpr('--++x')
      expect(expr).toMatchObject({ kind: 'UnaryExpr', operator: '--' })
    })

    it('should parse subtraction vs. negative number', () => {
      const expr1 = parseExpr('5 - 3')
      const expr2 = parseExpr('5 + -3')
      expect(expr1).toMatchObject({ kind: 'BinaryExpr', operator: '-' })
      expect(expr2).toMatchObject({ kind: 'BinaryExpr', operator: '+' })
    })

    it('should parse all comparison operators', () => {
      const exprs = ['a < b', 'a > b', 'a <= b', 'a >= b', 'a == b', 'a != b']
      exprs.forEach(e => {
        const expr = parseExpr(e)
        expect(expr).toMatchObject({ kind: 'BinaryExpr' })
      })
    })
  })
})
