import { describe, it, expect } from 'vitest'
import { lex } from './lexer'
import { parseExpression, parseProgram } from './parser'
import type { Expression } from './ast'

describe('Parser - Expressions', () => {
  function parseExpr(source: string): Expression {
    const tokens = lex(source)
    return parseExpression(tokens)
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

// ============================================================================
// Parser - Statements (Milestone 2)
// ============================================================================

describe('Parser - Statements', () => {
  describe('expression statements', () => {
    it('should parse simple expression statement', () => {
      const prog = lex('void main() { x + 5; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({ kind: 'ExprStmt', expression: { kind: 'BinaryExpr', operator: '+' } })
    })

    it('should parse function call as statement', () => {
      const prog = lex('void main() { printf(42); }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({ kind: 'ExprStmt', expression: { kind: 'CallExpr' } })
    })

    it('should parse assignment-like expression as statement', () => {
      const prog = lex('void main() { x++; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({ kind: 'ExprStmt', expression: { kind: 'PostfixExpr' } })
    })
  })

  describe('variable declarations', () => {
    it('should parse simple variable declaration', () => {
      const prog = lex('void main() { int x; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({
        kind: 'VarDeclStmt',
        declType: 'int',
        declarators: [{ name: 'x' }],
      })
    })

    it('should parse variable declaration with initializer', () => {
      const prog = lex('void main() { int x = 42; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({
        kind: 'VarDeclStmt',
        declType: 'int',
        declarators: [{ name: 'x', initializer: { kind: 'IntLiteral', value: 42 } }],
      })
    })

    it('should parse multiple variable declarations', () => {
      const prog = lex('void main() { int x, y = 5, z; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({
        kind: 'VarDeclStmt',
        declType: 'int',
      })
      const decl = stmt as any
      expect(decl.declarators.length).toBe(3)
      expect(decl.declarators[0]).toMatchObject({ name: 'x' })
      expect(decl.declarators[1]).toMatchObject({ name: 'y' })
      expect(decl.declarators[2]).toMatchObject({ name: 'z' })
    })

    it('should parse array declaration', () => {
      const prog = lex('void main() { int arr[10]; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({
        kind: 'VarDeclStmt',
        declType: 'int',
        declarators: [{ name: 'arr', arraySize: 10 }],
      })
    })

    it('should parse array declaration with initializer', () => {
      const prog = lex('void main() { int arr[3] = {1, 2, 3}; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({
        kind: 'VarDeclStmt',
        declarators: [
          {
            name: 'arr',
            arraySize: 3,
            initializer: expect.any(Array),
          },
        ],
      })
      const decl = stmt as any
      expect(decl.declarators[0].initializer).toHaveLength(3)
    })

    it('should parse different types', () => {
      const types = [
        { type: 'int x;', declType: 'int' },
        { type: 'float x;', declType: 'float' },
        { type: 'char x;', declType: 'char' },
        { type: 'double x;', declType: 'double' },
      ]

      types.forEach(({ type, declType }) => {
        const prog = lex(`void main() { ${type} }`)
        const program = parseProgram(prog)
        const stmt = program.functions[0].body.statements[0]
        expect(stmt).toMatchObject({ kind: 'VarDeclStmt', declType })
      })
    })
  })

  describe('return statements', () => {
    it('should parse return with value', () => {
      const prog = lex('void main() { return 42; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({
        kind: 'ReturnStmt',
        value: { kind: 'IntLiteral', value: 42 },
      })
    })

    it('should parse return without value', () => {
      const prog = lex('void main() { return; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({
        kind: 'ReturnStmt',
        value: undefined,
      })
    })

    it('should parse return with expression', () => {
      const prog = lex('void main() { return x + 1; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({
        kind: 'ReturnStmt',
        value: { kind: 'BinaryExpr', operator: '+' },
      })
    })
  })

  describe('break and continue', () => {
    it('should parse break statement', () => {
      const prog = lex('void main() { break; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({ kind: 'BreakStmt' })
    })

    it('should parse continue statement', () => {
      const prog = lex('void main() { continue; }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({ kind: 'ContinueStmt' })
    })
  })

  describe('blocks', () => {
    it('should parse empty block', () => {
      const prog = lex('void main() { {} }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({
        kind: 'BlockStmt',
        statements: [],
      })
    })

    it('should parse nested blocks', () => {
      const prog = lex('void main() { { int x; } }')
      const program = parseProgram(prog)
      const stmt = program.functions[0].body.statements[0]
      expect(stmt).toMatchObject({
        kind: 'BlockStmt',
        statements: [{ kind: 'VarDeclStmt' }],
      })
    })

    it('should parse block with multiple statements', () => {
      const prog = lex('void main() { int x; x = 5; }')
      const program = parseProgram(prog)
      const block = program.functions[0].body
      expect(block.statements).toHaveLength(2)
      expect(block.statements[0]).toMatchObject({ kind: 'VarDeclStmt' })
      expect(block.statements[1]).toMatchObject({ kind: 'ExprStmt' })
    })
  })

  describe('function declarations', () => {
    it('should parse function with no parameters', () => {
      const prog = lex('int main() { return 0; }')
      const program = parseProgram(prog)
      expect(program.functions).toHaveLength(1)
      const func = program.functions[0]
      expect(func).toMatchObject({
        kind: 'FunctionDecl',
        name: 'main',
        returnType: 'int',
        params: [],
      })
    })

    it('should parse function with parameters', () => {
      const prog = lex('int add(int a, int b) { return a + b; }')
      const program = parseProgram(prog)
      const func = program.functions[0]
      expect(func).toMatchObject({
        name: 'add',
        returnType: 'int',
        params: [
          { name: 'a', type: 'int' },
          { name: 'b', type: 'int' },
        ],
      })
    })

    it('should parse function with mixed parameter types', () => {
      const prog = lex('void process(int x, float y, char c) { }')
      const program = parseProgram(prog)
      const func = program.functions[0]
      expect(func.params).toHaveLength(3)
      expect(func.params[0]).toMatchObject({ type: 'int' })
      expect(func.params[1]).toMatchObject({ type: 'float' })
      expect(func.params[2]).toMatchObject({ type: 'char' })
    })

    it('should parse function with array parameter', () => {
      const prog = lex('int sum(int arr[10]) { return 0; }')
      const program = parseProgram(prog)
      const func = program.functions[0]
      expect(func.params[0]).toMatchObject({
        name: 'arr',
        type: 'int',
        arraySize: 10,
      })
    })

    it('should parse multiple functions', () => {
      const prog = lex('int foo() { return 1; } void bar() { }')
      const program = parseProgram(prog)
      expect(program.functions).toHaveLength(2)
      expect(program.functions[0]).toMatchObject({ name: 'foo', returnType: 'int' })
      expect(program.functions[1]).toMatchObject({ name: 'bar', returnType: 'void' })
    })
  })

  describe('complex straight-line programs', () => {
    it('should parse a program with variable declarations and returns', () => {
      const source = `
        int main() {
          int x = 5;
          int y = 10;
          return x + y;
        }
      `
      const prog = lex(source)
      const program = parseProgram(prog)
      expect(program.functions).toHaveLength(1)
      const func = program.functions[0]
      expect(func.body.statements).toHaveLength(3)
      expect(func.body.statements[0]).toMatchObject({ kind: 'VarDeclStmt' })
      expect(func.body.statements[1]).toMatchObject({ kind: 'VarDeclStmt' })
      expect(func.body.statements[2]).toMatchObject({ kind: 'ReturnStmt' })
    })

    it('should parse function with various statement types', () => {
      const source = `
        void demo() {
          int x = 0;
          x++;
          float arr[5] = {1, 2, 3, 4, 5};
          return;
        }
      `
      const prog = lex(source)
      const program = parseProgram(prog)
      const func = program.functions[0]
      expect(func.body.statements).toHaveLength(4)
    })
  })

  describe('error handling', () => {
    it('should reject missing semicolon after expression', () => {
      const prog = lex('void main() { x + 5 }')
      expect(() => parseProgram(prog)).toThrow()
    })

    it('should reject missing closing brace', () => {
      const prog = lex('void main() { int x;')
      expect(() => parseProgram(prog)).toThrow()
    })

    it('should reject missing closing paren in parameters', () => {
      const prog = lex('void foo(int x { }')
      expect(() => parseProgram(prog)).toThrow()
    })

    it('should parse assignment to existing variable', () => {
      const prog = lex('void main() { int x; x = 5; }')
      const program = parseProgram(prog)
      const block = program.functions[0].body
      expect(block.statements).toHaveLength(2)
      expect(block.statements[1]).toMatchObject({
        kind: 'ExprStmt',
        expression: { kind: 'BinaryExpr', operator: '=' },
      })
    })
  })
})
