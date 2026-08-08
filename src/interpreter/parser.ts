/**
 * Expression parser for C (subset).
 * Recursive descent with precedence climbing for binary operators.
 * Milestone 1 scope: expressions only.
 */

import type { Token, TokenType } from './tokens'
import type { Expression, BinaryOp, Identifier } from './ast'

interface ParseError {
  kind: 'ParseError'
  line: number
  column?: number
  message: string
  hint?: string
}

export class Parser {
  private tokens: Token[] = []
  private pos = 0

  constructor(tokens: Token[]) {
    this.tokens = tokens
  }

  /**
   * Parse a single expression. Entry point for Milestone 1.
   * Throws ParseError on failure.
   */
  parseExpression(): Expression {
    const expr = this.parseExpressionInternal()
    if (this.current().type !== 'EOF') {
      throw this.error('Expected end of input', 'Extra tokens after expression')
    }
    return expr
  }

  /**
   * Parse an expression without expecting EOF.
   * Used internally for subexpressions.
   */
  private parseExpressionInternal(): Expression {
    return this.parseAssignment()
  }

  // ========================================================================
  // Precedence climbing for binary operators (lowest to highest precedence)
  // ========================================================================

  private parseAssignment(): Expression {
    const expr = this.parseTernary()

    if (this.matchTypes(['ASSIGN', 'PLUS_ASSIGN', 'MINUS_ASSIGN', 'STAR_ASSIGN', 'SLASH_ASSIGN', 'PERCENT_ASSIGN'])) {
      // For now, treat assignment as a special case — just error if it appears
      // (assignments are statement-level, not expressions in strict C)
      throw this.error('Assignment operators not supported in expression context', 'Did you mean to use this in a statement?')
    }

    return expr
  }

  private parseTernary(): Expression {
    let expr = this.parseLogicalOr()

    if (this.matchTypes(['QUESTION'])) {
      const consequent = this.parseExpressionInternal()
      this.consume('COLON', 'Expected `:` in ternary expression')
      const alternate = this.parseTernary()
      return {
        kind: 'TernaryExpr' as const,
        condition: expr,
        consequent,
        alternate,
        line: expr.line,
      }
    }

    return expr
  }

  private parseLogicalOr(): Expression {
    return this.parseBinaryExpr(() => this.parseLogicalAnd(), ['OR'])
  }

  private parseLogicalAnd(): Expression {
    return this.parseBinaryExpr(() => this.parseEquality(), ['AND'])
  }

  private parseEquality(): Expression {
    return this.parseBinaryExpr(() => this.parseRelational(), ['EQ', 'NEQ'])
  }

  private parseRelational(): Expression {
    return this.parseBinaryExpr(() => this.parseAdditive(), ['LT', 'GT', 'LTE', 'GTE'])
  }

  private parseAdditive(): Expression {
    return this.parseBinaryExpr(() => this.parseMultiplicative(), ['PLUS', 'MINUS'])
  }

  private parseMultiplicative(): Expression {
    return this.parseBinaryExpr(() => this.parseUnary(), ['STAR', 'SLASH', 'PERCENT'])
  }

  private parseUnary(): Expression {
    const line = this.current().line

    if (this.matchTypes(['NOT', 'MINUS', 'INCREMENT', 'DECREMENT'])) {
      const op = this.previous().lexeme
      const operand = this.parseUnary()
      return { kind: 'UnaryExpr' as const, operator: op as any, operand, isPrefix: true, line }
    }

    if (this.matchTypes(['PLUS'])) {
      // Unary plus: just recurse and return the operand
      return this.parseUnary()
    }

    return this.parsePostfix()
  }

  private parsePostfix(): Expression {
    let expr = this.parsePrimary()

    while (true) {
      if (this.matchTypes(['INCREMENT', 'DECREMENT'])) {
        const op = this.previous().lexeme as '++' | '--'
        expr = { kind: 'PostfixExpr' as const, operand: expr, operator: op, line: expr.line }
      } else if (this.matchTypes(['LPAREN'])) {
        // Function call
        const args = this.parseCallArgs()
        this.consume('RPAREN', 'Expected `)` after call arguments')
        if (expr.kind !== 'Identifier') {
          throw this.error('Only identifiers can be called', 'Function call on non-identifier')
        }
        expr = { kind: 'CallExpr' as const, callee: expr as Identifier, args, line: expr.line }
      } else if (this.matchTypes(['LBRACKET'])) {
        // Array access
        const index = this.parseExpressionInternal()
        this.consume('RBRACKET', 'Expected `]` after array index')
        expr = { kind: 'ArrayAccessExpr' as const, array: expr, index, line: expr.line }
      } else {
        break
      }
    }

    return expr
  }

  private parsePrimary(): Expression {
    const line = this.current().line
    const current = this.current()

    // Literals
    if (current.type === 'INT_LITERAL') {
      this.advance()
      return { kind: 'IntLiteral' as const, value: current.value as number, line }
    }

    if (current.type === 'FLOAT_LITERAL') {
      this.advance()
      return { kind: 'FloatLiteral' as const, value: current.value as number, line }
    }

    if (current.type === 'CHAR_LITERAL') {
      this.advance()
      return { kind: 'CharLiteral' as const, value: current.value as number, line }
    }

    if (current.type === 'STRING_LITERAL') {
      this.advance()
      return { kind: 'StringLiteral' as const, value: current.value as string, line }
    }

    // Identifier (or function call/array access via postfix)
    if (current.type === 'IDENTIFIER') {
      this.advance()
      return { kind: 'Identifier' as const, name: current.lexeme, line }
    }

    // Parenthesized expression (or cast)
    if (current.type === 'LPAREN') {
      this.advance()

      // Try to parse as a cast: (TYPE) EXPRESSION
      const typeToken = this.current()
      if (this.isType(typeToken)) {
        const typeName = typeToken.lexeme as any
        this.advance()
        this.consume('RPAREN', 'Expected `)` after cast type')

        // Check if this looks like a cast (unary operator follows, or a primary)
        // For simplicity, always treat (TYPE) as a cast attempt and parse the operand
        const operand = this.parseUnary()
        return { kind: 'CastExpr' as const, targetType: typeName, operand, line }
      }

      // Otherwise, it's a parenthesized expression
      const expr = this.parseExpressionInternal()
      this.consume('RPAREN', 'Expected `)` after expression')
      return expr
    }

    throw this.error(`Unexpected token: ${current.lexeme}`, 'Expected a value (literal, identifier, or parenthesized expression)')
  }

  // ========================================================================
  // Helper methods
  // ========================================================================

  private parseBinaryExpr(parseNextLevel: () => Expression, operatorTokens: TokenType[]): Expression {
    let expr = parseNextLevel()

    while (this.matchTypes(operatorTokens)) {
      const operator = this.previous().lexeme as BinaryOp
      const line = expr.line
      const right = parseNextLevel()
      expr = { kind: 'BinaryExpr' as const, operator, left: expr, right, line }
    }

    return expr
  }

  private parseCallArgs(): Expression[] {
    const args: Expression[] = []

    if (this.current().type !== 'RPAREN') {
      do {
        args.push(this.parseExpressionInternal())
      } while (this.matchTypes(['COMMA']))
    }

    return args
  }

  private isType(token: Token): boolean {
    return ['INT_KW', 'FLOAT_KW', 'CHAR_KW', 'DOUBLE_KW', 'VOID_KW'].includes(token.type)
  }

  private matchTypes(types: TokenType[]): boolean {
    for (const type of types) {
      if (this.check(type)) {
        this.advance()
        return true
      }
    }
    return false
  }

  private check(type: TokenType): boolean {
    return this.current().type === type
  }

  private advance(): Token {
    if (this.current().type !== 'EOF') {
      this.pos++
    }
    return this.previous()
  }

  private current(): Token {
    return this.tokens[this.pos] || { type: 'EOF', lexeme: '', line: 0, column: 0 }
  }

  private previous(): Token {
    return this.tokens[this.pos - 1]
  }

  private consume(type: TokenType, message: string): Token {
    if (this.check(type)) return this.advance()
    throw this.error(message)
  }

  private error(message: string, hint?: string): ParseError {
    const current = this.current()
    return {
      kind: 'ParseError',
      line: current.line,
      column: current.column,
      message,
      hint,
    }
  }
}


export function parse(tokens: Token[]): Expression {
  return new Parser(tokens).parseExpression()
}

export type { ParseError }
