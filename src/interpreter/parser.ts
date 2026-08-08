/**
 * Expression parser for C (subset).
 * Recursive descent with precedence climbing for binary operators.
 * Milestone 1 scope: expressions only.
 */

import type { Token, TokenType } from './tokens'
import type { Expression, BinaryOp, Identifier, Statement, BlockStmt, FunctionDecl, Program, VarDeclStmt, CType } from './ast'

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
  // Program and Function Parsing (Milestone 2)
  // ========================================================================

  /**
   * Parse a complete program: optional #include, then function declarations.
   * Entry point for full program parsing.
   */
  parseProgram(): Program {
    const functions: FunctionDecl[] = []

    while (this.current().type !== 'EOF') {
      const func = this.parseFunctionDecl()
      functions.push(func)
    }

    return { kind: 'Program', functions }
  }

  /**
   * Parse a function declaration: TYPE NAME(params) { body }
   */
  private parseFunctionDecl(): FunctionDecl {
    const line = this.current().line
    const returnType = this.parseType()
    const name = this.consume('IDENTIFIER', 'Expected function name').lexeme
    this.consume('LPAREN', "Expected '(' after function name")

    // Parse parameters
    const params: { name: string; type: CType; arraySize?: number }[] = []
    if (!this.check('RPAREN')) {
      do {
        const paramType = this.parseType()
        const paramName = this.consume('IDENTIFIER', 'Expected parameter name').lexeme
        let arraySize: number | undefined
        if (this.matchTypes(['LBRACKET'])) {
          const sizeToken = this.consume('INT_LITERAL', 'Expected array size')
          arraySize = sizeToken.value as number
          this.consume('RBRACKET', "Expected ']'")
        }
        params.push({ name: paramName, type: paramType, arraySize })
      } while (this.matchTypes(['COMMA']))
    }

    this.consume('RPAREN', "Expected ')' after parameters")

    const body = this.parseBlock()

    return { kind: 'FunctionDecl', name, returnType, params, body, line }
  }

  // ========================================================================
  // Statement Parsing (Milestone 2+)
  // ========================================================================

  /**
   * Parse a statement (expression, variable declaration, block, or control flow).
   */
  private parseStatement(): Statement {
    const line = this.current().line

    // Variable declaration: TYPE NAME ...;
    if (this.isType(this.current())) {
      return this.parseVarDecl()
    }

    // Block: { ... }
    if (this.check('LBRACE')) {
      return this.parseBlock()
    }

    // If statement
    if (this.matchTypes(['IF'])) {
      return this.parseIfStmt(line)
    }

    // Switch statement
    if (this.matchTypes(['SWITCH'])) {
      return this.parseSwitchStmt(line)
    }

    // For loop
    if (this.matchTypes(['FOR'])) {
      return this.parseForStmt(line)
    }

    // While loop
    if (this.matchTypes(['WHILE'])) {
      return this.parseWhileStmt(line)
    }

    // Do-while loop
    if (this.matchTypes(['DO'])) {
      return this.parseDoWhileStmt(line)
    }

    // Return statement
    if (this.matchTypes(['RETURN'])) {
      let value: Expression | undefined
      if (!this.check('SEMICOLON')) {
        value = this.parseExpressionInternal()
      }
      this.consume('SEMICOLON', "Expected ';' after return statement")
      return { kind: 'ReturnStmt' as const, value, line }
    }

    // Break statement
    if (this.matchTypes(['BREAK'])) {
      this.consume('SEMICOLON', "Expected ';' after break")
      return { kind: 'BreakStmt' as const, line }
    }

    // Continue statement
    if (this.matchTypes(['CONTINUE'])) {
      this.consume('SEMICOLON', "Expected ';' after continue")
      return { kind: 'ContinueStmt' as const, line }
    }

    // Expression statement
    const expr = this.parseExpressionInternal()
    this.consume('SEMICOLON', "Expected ';' after expression")
    return { kind: 'ExprStmt' as const, expression: expr, line }
  }

  private parseIfStmt(line: number): Statement {
    this.consume('LPAREN', "Expected '(' after if")
    const condition = this.parseExpressionInternal()
    this.consume('RPAREN', "Expected ')' after if condition")
    const thenBranch = this.parseStatement()
    let elseBranch: Statement | undefined
    if (this.matchTypes(['ELSE'])) {
      elseBranch = this.parseStatement()
    }
    return { kind: 'IfStmt' as const, condition, thenBranch, elseBranch, line }
  }

  private parseSwitchStmt(line: number): Statement {
    this.consume('LPAREN', "Expected '(' after switch")
    const expression = this.parseExpressionInternal()
    this.consume('RPAREN', "Expected ')' after switch expression")
    this.consume('LBRACE', "Expected '{' after switch")

    const cases: any[] = []
    while (!this.check('RBRACE') && !this.check('EOF')) {
      if (this.matchTypes(['CASE'])) {
        const label = this.parseExpressionInternal()
        this.consume('COLON', "Expected ':' after case label")
        const statements: Statement[] = []
        while (!this.check('CASE') && !this.check('DEFAULT') && !this.check('RBRACE')) {
          statements.push(this.parseStatement())
        }
        cases.push({ label, statements, line: this.current().line })
      } else if (this.matchTypes(['DEFAULT'])) {
        this.consume('COLON', "Expected ':' after default")
        const statements: Statement[] = []
        while (!this.check('CASE') && !this.check('DEFAULT') && !this.check('RBRACE')) {
          statements.push(this.parseStatement())
        }
        cases.push({ label: 'default' as const, statements, line: this.current().line })
      } else {
        throw this.error("Expected 'case' or 'default' in switch")
      }
    }
    this.consume('RBRACE', "Expected '}' after switch body")
    return { kind: 'SwitchStmt' as const, expression, cases, line }
  }

  private parseForStmt(line: number): Statement {
    this.consume('LPAREN', "Expected '(' after for")
    let init: Statement | undefined
    if (!this.check('SEMICOLON')) {
      if (this.isType(this.current())) {
        init = this.parseVarDecl()
        // parseVarDecl already consumes the semicolon
      } else {
        const expr = this.parseExpressionInternal()
        this.consume('SEMICOLON', "Expected ';' after for init")
        init = { kind: 'ExprStmt' as const, expression: expr, line }
      }
    } else {
      this.advance() // consume semicolon
    }

    let condition: Expression | undefined
    if (!this.check('SEMICOLON')) {
      condition = this.parseExpressionInternal()
    }
    this.consume('SEMICOLON', "Expected ';' after for condition")

    let update: Expression | undefined
    if (!this.check('RPAREN')) {
      update = this.parseExpressionInternal()
    }
    this.consume('RPAREN', "Expected ')' after for clauses")

    const body = this.parseStatement()
    return { kind: 'ForStmt' as const, init, condition, update, body, line }
  }

  private parseWhileStmt(line: number): Statement {
    this.consume('LPAREN', "Expected '(' after while")
    const condition = this.parseExpressionInternal()
    this.consume('RPAREN', "Expected ')' after while condition")
    const body = this.parseStatement()
    return { kind: 'WhileStmt' as const, condition, body, line }
  }

  private parseDoWhileStmt(line: number): Statement {
    const body = this.parseStatement()
    this.consume('WHILE', "Expected 'while' after do body")
    this.consume('LPAREN', "Expected '(' after while")
    const condition = this.parseExpressionInternal()
    this.consume('RPAREN', "Expected ')' after while condition")
    this.consume('SEMICOLON', "Expected ';' after do-while statement")
    return { kind: 'DoWhileStmt' as const, body, condition, line }
  }

  /**
   * Parse a variable declaration: TYPE NAME [= INIT] [, NAME2 [= INIT2]] ...;
   */
  private parseVarDecl(): VarDeclStmt {
    const line = this.current().line
    const declType = this.parseType()
    const declarators: VarDeclStmt['declarators'] = []

    do {
      const name = this.consume('IDENTIFIER', 'Expected variable name').lexeme
      let arraySize: number | undefined
      let initializer: Expression | Expression[] | undefined

      // Array declaration: NAME[SIZE]
      if (this.matchTypes(['LBRACKET'])) {
        const sizeToken = this.consume('INT_LITERAL', 'Expected array size')
        arraySize = sizeToken.value as number
        this.consume('RBRACKET', "Expected ']'")
      }

      // Initializer: = VALUE or = {V1, V2, ...}
      if (this.matchTypes(['ASSIGN'])) {
        if (this.check('LBRACE')) {
          // Array initializer: {v1, v2, ...}
          this.advance() // {
          const values: Expression[] = []
          if (!this.check('RBRACE')) {
            do {
              values.push(this.parseExpressionInternal())
            } while (this.matchTypes(['COMMA']))
          }
          this.consume('RBRACE', "Expected '}'")
          initializer = values
        } else {
          // Simple initializer
          initializer = this.parseExpressionInternal()
        }
      }

      declarators.push({ name, arraySize, initializer })
    } while (this.matchTypes(['COMMA']))

    this.consume('SEMICOLON', "Expected ';' after variable declaration")
    return { kind: 'VarDeclStmt' as const, declType, declarators, line }
  }

  /**
   * Parse a block: { statement* }
   */
  private parseBlock(): BlockStmt {
    const line = this.current().line
    this.consume('LBRACE', "Expected '{'")

    const statements: Statement[] = []
    while (!this.check('RBRACE') && !this.check('EOF')) {
      statements.push(this.parseStatement())
    }

    this.consume('RBRACE', "Expected '}'")
    return { kind: 'BlockStmt' as const, statements, line }
  }

  // ========================================================================
  // Helper methods
  // ========================================================================

  /**
   * Parse a C type keyword (int, float, char, double, void).
   */
  private parseType(): CType {
    const token = this.current()
    if (token.type === 'INT_KW') {
      this.advance()
      return 'int'
    }
    if (token.type === 'FLOAT_KW') {
      this.advance()
      return 'float'
    }
    if (token.type === 'CHAR_KW') {
      this.advance()
      return 'char'
    }
    if (token.type === 'DOUBLE_KW') {
      this.advance()
      return 'double'
    }
    if (token.type === 'VOID_KW') {
      this.advance()
      return 'void'
    }
    throw this.error('Expected a type (int, float, char, double, void)', 'Unknown type keyword')
  }

  // ========================================================================
  // Precedence climbing for binary operators (lowest to highest precedence)
  // ========================================================================

  private parseAssignment(): Expression {
    const expr = this.parseTernary()

    if (this.matchTypes(['ASSIGN', 'PLUS_ASSIGN', 'MINUS_ASSIGN', 'STAR_ASSIGN', 'SLASH_ASSIGN', 'PERCENT_ASSIGN'])) {
      const operator = this.previous().lexeme as BinaryOp
      const line = expr.line
      // In C, assignment is an expression with right-to-left associativity
      // So we recursively parse the right side which allows chaining: a = b = c
      const right = this.parseAssignment()
      return { kind: 'BinaryExpr' as const, operator, left: expr, right, line }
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


/**
 * Parse an expression from tokens.
 */
export function parseExpression(tokens: Token[]): Expression {
  return new Parser(tokens).parseExpression()
}

/**
 * Parse a complete program from tokens.
 */
export function parseProgram(tokens: Token[]): Program {
  return new Parser(tokens).parseProgram()
}

export type { ParseError }
