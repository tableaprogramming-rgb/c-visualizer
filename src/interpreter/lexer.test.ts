import { describe, it, expect } from 'vitest'
import { lex } from './lexer'

describe('Lexer', () => {
  describe('keywords', () => {
    it('should tokenize type keywords', () => {
      const tokens = lex('int float char double void')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'INT_KW', lexeme: 'int' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'FLOAT_KW', lexeme: 'float' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'CHAR_KW', lexeme: 'char' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'DOUBLE_KW', lexeme: 'double' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'VOID_KW', lexeme: 'void' }))
    })

    it('should tokenize control flow keywords', () => {
      const tokens = lex('if else for while do switch case default break continue return')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IF' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'ELSE' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'FOR' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'WHILE' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'DO' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'SWITCH' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'CASE' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'DEFAULT' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'BREAK' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'CONTINUE' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'RETURN' }))
    })
  })

  describe('identifiers', () => {
    it('should tokenize identifiers', () => {
      const tokens = lex('x foo_bar _private ABC123')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'x' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'foo_bar' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: '_private' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'ABC123' }))
    })
  })

  describe('integer literals', () => {
    it('should tokenize decimal integers', () => {
      const tokens = lex('0 42 1234')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'INT_LITERAL', value: 0 }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'INT_LITERAL', value: 42 }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'INT_LITERAL', value: 1234 }))
    })

    it('should tokenize negative integers (as unary minus + positive)', () => {
      const tokens = lex('-5')
      expect(tokens[0]).toMatchObject({ type: 'MINUS', lexeme: '-' })
      expect(tokens[1]).toMatchObject({ type: 'INT_LITERAL', value: 5 })
    })
  })

  describe('float literals', () => {
    it('should tokenize floats with decimal part', () => {
      const tokens = lex('3.14 0.0 1.5')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'FLOAT_LITERAL', value: 3.14 }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'FLOAT_LITERAL', value: 0.0 }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'FLOAT_LITERAL', value: 1.5 }))
    })

    it('should tokenize floats with exponent notation', () => {
      const tokens = lex('1e5 1.5e-3 2E+10')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'FLOAT_LITERAL' }))
      expect(tokens[0].value).toBe(1e5)
      expect(tokens[1].value).toBeCloseTo(1.5e-3)
      expect(tokens[2].value).toBe(2e10)
    })
  })

  describe('character literals', () => {
    it('should tokenize character literals', () => {
      const tokens = lex("'a' 'A' '0' ' '")
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'CHAR_LITERAL', value: 'a'.charCodeAt(0) }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'CHAR_LITERAL', value: 'A'.charCodeAt(0) }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'CHAR_LITERAL', value: '0'.charCodeAt(0) }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'CHAR_LITERAL', value: ' '.charCodeAt(0) }))
    })

    it('should tokenize escaped character literals', () => {
      const tokens = lex("'\\n' '\\t' '\\\\' '\\''")
      expect(tokens[0]).toMatchObject({ type: 'CHAR_LITERAL', value: '\n'.charCodeAt(0) })
      expect(tokens[1]).toMatchObject({ type: 'CHAR_LITERAL', value: '\t'.charCodeAt(0) })
      expect(tokens[2]).toMatchObject({ type: 'CHAR_LITERAL', value: '\\'.charCodeAt(0) })
      expect(tokens[3]).toMatchObject({ type: 'CHAR_LITERAL', value: "'".charCodeAt(0) })
    })
  })

  describe('string literals', () => {
    it('should tokenize string literals', () => {
      const tokens = lex('"hello" "world" ""')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'STRING_LITERAL', value: 'hello' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'STRING_LITERAL', value: 'world' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'STRING_LITERAL', value: '' }))
    })

    it('should handle escaped characters in strings', () => {
      const tokens = lex('"hello\\nworld" "tab\\there"')
      expect(tokens[0]).toMatchObject({ type: 'STRING_LITERAL', value: 'hello\nworld' })
      expect(tokens[1]).toMatchObject({ type: 'STRING_LITERAL', value: 'tab\there' })
    })
  })

  describe('operators', () => {
    it('should tokenize arithmetic operators', () => {
      const tokens = lex('+ - * / %')
      expect(tokens[0]).toMatchObject({ type: 'PLUS' })
      expect(tokens[1]).toMatchObject({ type: 'MINUS' })
      expect(tokens[2]).toMatchObject({ type: 'STAR' })
      expect(tokens[3]).toMatchObject({ type: 'SLASH' })
      expect(tokens[4]).toMatchObject({ type: 'PERCENT' })
    })

    it('should tokenize comparison operators', () => {
      const tokens = lex('== != < > <= >=')
      expect(tokens[0]).toMatchObject({ type: 'EQ' })
      expect(tokens[1]).toMatchObject({ type: 'NEQ' })
      expect(tokens[2]).toMatchObject({ type: 'LT' })
      expect(tokens[3]).toMatchObject({ type: 'GT' })
      expect(tokens[4]).toMatchObject({ type: 'LTE' })
      expect(tokens[5]).toMatchObject({ type: 'GTE' })
    })

    it('should tokenize logical operators', () => {
      const tokens = lex('&& || !')
      expect(tokens[0]).toMatchObject({ type: 'AND' })
      expect(tokens[1]).toMatchObject({ type: 'OR' })
      expect(tokens[2]).toMatchObject({ type: 'NOT' })
    })

    it('should tokenize increment/decrement', () => {
      const tokens = lex('++ --')
      expect(tokens[0]).toMatchObject({ type: 'INCREMENT' })
      expect(tokens[1]).toMatchObject({ type: 'DECREMENT' })
    })

    it('should tokenize assignment operators', () => {
      const tokens = lex('= += -= *= /= %=')
      expect(tokens[0]).toMatchObject({ type: 'ASSIGN' })
      expect(tokens[1]).toMatchObject({ type: 'PLUS_ASSIGN' })
      expect(tokens[2]).toMatchObject({ type: 'MINUS_ASSIGN' })
      expect(tokens[3]).toMatchObject({ type: 'STAR_ASSIGN' })
      expect(tokens[4]).toMatchObject({ type: 'SLASH_ASSIGN' })
      expect(tokens[5]).toMatchObject({ type: 'PERCENT_ASSIGN' })
    })

    it('should distinguish == from =', () => {
      const tokens = lex('x == y')
      expect(tokens[1]).toMatchObject({ type: 'EQ' })
    })

    it('should distinguish -- from - -', () => {
      const tokens1 = lex('x--')
      const tokens2 = lex('x - -y')
      expect(tokens1[1]).toMatchObject({ type: 'DECREMENT' })
      expect(tokens2[1]).toMatchObject({ type: 'MINUS' })
      expect(tokens2[2]).toMatchObject({ type: 'MINUS' })
    })
  })

  describe('delimiters', () => {
    it('should tokenize delimiters', () => {
      const tokens = lex('( ) { } [ ] ; , : ?')
      expect(tokens[0]).toMatchObject({ type: 'LPAREN' })
      expect(tokens[1]).toMatchObject({ type: 'RPAREN' })
      expect(tokens[2]).toMatchObject({ type: 'LBRACE' })
      expect(tokens[3]).toMatchObject({ type: 'RBRACE' })
      expect(tokens[4]).toMatchObject({ type: 'LBRACKET' })
      expect(tokens[5]).toMatchObject({ type: 'RBRACKET' })
      expect(tokens[6]).toMatchObject({ type: 'SEMICOLON' })
      expect(tokens[7]).toMatchObject({ type: 'COMMA' })
      expect(tokens[8]).toMatchObject({ type: 'COLON' })
      expect(tokens[9]).toMatchObject({ type: 'QUESTION' })
    })
  })

  describe('comments', () => {
    it('should skip single-line comments', () => {
      const tokens = lex('int x; // this is a comment\nint y;')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'INT_KW' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'x' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'y' }))
      expect(tokens.some(t => t.lexeme.includes('comment'))).toBe(false)
    })

    it('should skip multi-line comments', () => {
      const tokens = lex('int x; /* comment here */ int y;')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'INT_KW' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'x' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'y' }))
    })

    it('should handle nested multi-line comments (/* /* */ */)', () => {
      const tokens = lex('/* outer /* inner */ still in comment */ int x;')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'INT_KW' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'x' }))
    })
  })

  describe('#include directives', () => {
    it('should skip #include directives', () => {
      const tokens = lex('#include <stdio.h>\nint x;')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'INT_KW' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'x' }))
      expect(tokens.some(t => t.lexeme.includes('#'))).toBe(false)
      expect(tokens.some(t => t.lexeme.includes('stdio'))).toBe(false)
    })
  })

  describe('whitespace', () => {
    it('should skip whitespace', () => {
      const tokens = lex('int   x  \n  int   y')
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'INT_KW' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'x' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'INT_KW' }))
      expect(tokens).toContainEqual(expect.objectContaining({ type: 'IDENTIFIER', lexeme: 'y' }))
    })
  })

  describe('line and column tracking', () => {
    it('should track line and column numbers', () => {
      const tokens = lex('x y\nz')
      expect(tokens[0]).toMatchObject({ line: 1, column: 1 })
      expect(tokens[1]).toMatchObject({ line: 1 })
      expect(tokens[2]).toMatchObject({ line: 2 })
    })
  })

  describe('EOF token', () => {
    it('should always end with EOF token', () => {
      const tokens = lex('int x')
      expect(tokens[tokens.length - 1]).toMatchObject({ type: 'EOF' })
    })
  })

  describe('complex expressions', () => {
    it('should tokenize a complex expression', () => {
      const tokens = lex('2 * x + 3.14 == arr[i++] && func(y, "hello")')
      const types = tokens.slice(0, -1).map(t => t.type)
      expect(types).toContain('INT_LITERAL')
      expect(types).toContain('STAR')
      expect(types).toContain('IDENTIFIER')
      expect(types).toContain('PLUS')
      expect(types).toContain('FLOAT_LITERAL')
      expect(types).toContain('EQ')
      expect(types).toContain('LBRACKET')
      expect(types).toContain('INCREMENT')
      expect(types).toContain('RBRACKET')
      expect(types).toContain('AND')
      expect(types).toContain('LPAREN')
      expect(types).toContain('STRING_LITERAL')
      expect(types).toContain('RPAREN')
    })
  })
})
