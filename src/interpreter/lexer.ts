/**
 * Lexer for C (subset).
 * Single-pass tokenization with line/column tracking.
 * Automatically skips comments and #include directives.
 */

import type { Token, TokenType } from './tokens'

interface LexerState {
  input: string
  pos: number
  line: number
  column: number
}

const KEYWORDS: Record<string, TokenType> = {
  int: 'INT_KW',
  float: 'FLOAT_KW',
  char: 'CHAR_KW',
  double: 'DOUBLE_KW',
  void: 'VOID_KW',
  if: 'IF',
  else: 'ELSE',
  switch: 'SWITCH',
  case: 'CASE',
  default: 'DEFAULT',
  break: 'BREAK',
  continue: 'CONTINUE',
  for: 'FOR',
  while: 'WHILE',
  do: 'DO',
  return: 'RETURN',
}

export class Lexer {
  private state: LexerState
  private tokens: Token[] = []

  constructor(input: string) {
    this.state = {
      input,
      pos: 0,
      line: 1,
      column: 1,
    }
  }

  tokenize(): Token[] {
    while (this.state.pos < this.state.input.length) {
      this.skipWhitespaceAndComments()

      if (this.state.pos >= this.state.input.length) break

      // Check for #include and skip the entire line
      if (this.peekChar() === '#') {
        this.skipPreprocessorDirective()
        continue
      }

      const token = this.scanToken()
      if (token) {
        this.tokens.push(token)
      }
    }

    this.tokens.push({
      type: 'EOF',
      lexeme: '',
      line: this.state.line,
      column: this.state.column,
    })

    return this.tokens
  }

  private peekChar(offset = 0): string {
    const pos = this.state.pos + offset
    return pos < this.state.input.length ? this.state.input[pos] : '\0'
  }

  private advanceChar(): string {
    const char = this.state.input[this.state.pos]
    this.state.pos++
    if (char === '\n') {
      this.state.line++
      this.state.column = 1
    } else {
      this.state.column++
    }
    return char
  }

  private skipWhitespaceAndComments() {
    while (true) {
      const char = this.peekChar()

      if (char === ' ' || char === '\t' || char === '\r' || char === '\n') {
        this.advanceChar()
      } else if (char === '/' && this.peekChar(1) === '/') {
        // Single-line comment
        while (this.peekChar() !== '\n' && this.peekChar() !== '\0') {
          this.advanceChar()
        }
      } else if (char === '/' && this.peekChar(1) === '*') {
        // Multi-line comment
        this.advanceChar() // /
        this.advanceChar() // *
        while (!(this.peekChar() === '*' && this.peekChar(1) === '/') && this.peekChar() !== '\0') {
          this.advanceChar()
        }
        if (this.peekChar() === '*') {
          this.advanceChar()
          this.advanceChar()
        }
      } else {
        break
      }
    }
  }

  private skipPreprocessorDirective() {
    // Skip until end of line
    while (this.peekChar() !== '\n' && this.peekChar() !== '\0') {
      this.advanceChar()
    }
    if (this.peekChar() === '\n') {
      this.advanceChar()
    }
  }

  private scanToken(): Token | null {
    const startLine = this.state.line
    const startColumn = this.state.column
    const char = this.peekChar()

    // String literals
    if (char === '"') {
      return this.scanStringLiteral(startLine, startColumn)
    }

    // Character literals
    if (char === "'") {
      return this.scanCharLiteral(startLine, startColumn)
    }

    // Numbers
    if (this.isDigit(char)) {
      return this.scanNumber(startLine, startColumn)
    }

    // Identifiers and keywords
    if (this.isLetter(char) || char === '_') {
      return this.scanIdentifierOrKeyword(startLine, startColumn)
    }

    // Operators and delimiters
    return this.scanOperatorOrDelimiter(startLine, startColumn)
  }

  private scanStringLiteral(startLine: number, startColumn: number): Token {
    const lexemeStart = this.state.pos // Remember position for lexeme extraction
    this.advanceChar() // "

    let content = ''
    while (this.peekChar() !== '"' && this.peekChar() !== '\0') {
      if (this.peekChar() === '\\') {
        this.advanceChar()
        const escaped = this.advanceChar()
        content += this.unescapeChar(escaped)
      } else {
        content += this.advanceChar()
      }
    }

    if (this.peekChar() === '"') {
      this.advanceChar()
    }

    return {
      type: 'STRING_LITERAL',
      lexeme: this.state.input.substring(lexemeStart, this.state.pos),
      value: content,
      line: startLine,
      column: startColumn,
    }
  }

  private scanCharLiteral(startLine: number, startColumn: number): Token {
    const lexemeStart = this.state.pos
    this.advanceChar() // '

    let charValue = 0
    if (this.peekChar() === '\\') {
      this.advanceChar()
      const escaped = this.advanceChar()
      charValue = this.unescapeChar(escaped).charCodeAt(0)
    } else if (this.peekChar() !== "'") {
      charValue = this.advanceChar().charCodeAt(0)
    }

    if (this.peekChar() === "'") {
      this.advanceChar()
    }

    return {
      type: 'CHAR_LITERAL',
      lexeme: this.state.input.substring(lexemeStart, this.state.pos),
      value: charValue,
      line: startLine,
      column: startColumn,
    }
  }

  private scanNumber(startLine: number, startColumn: number): Token {
    const lexemeStart = this.state.pos
    let isFloat = false

    // Integer part
    while (this.isDigit(this.peekChar())) {
      this.advanceChar()
    }

    // Decimal part
    if (this.peekChar() === '.' && this.isDigit(this.peekChar(1))) {
      isFloat = true
      this.advanceChar() // .
      while (this.isDigit(this.peekChar())) {
        this.advanceChar()
      }
    }

    // Exponent part (optional for floats)
    if ((this.peekChar() === 'e' || this.peekChar() === 'E') && this.isDigitOrSign(this.peekChar(1))) {
      isFloat = true
      this.advanceChar() // e
      if (this.peekChar() === '+' || this.peekChar() === '-') {
        this.advanceChar()
      }
      while (this.isDigit(this.peekChar())) {
        this.advanceChar()
      }
    }

    const lexeme = this.state.input.substring(lexemeStart, this.state.pos)
    const value = isFloat ? parseFloat(lexeme) : parseInt(lexeme, 10)

    return {
      type: isFloat ? 'FLOAT_LITERAL' : 'INT_LITERAL',
      lexeme,
      value,
      line: startLine,
      column: startColumn,
    }
  }

  private scanIdentifierOrKeyword(startLine: number, startColumn: number): Token {
    const lexemeStart = this.state.pos

    while (this.isLetter(this.peekChar()) || this.isDigit(this.peekChar()) || this.peekChar() === '_') {
      this.advanceChar()
    }

    const lexeme = this.state.input.substring(lexemeStart, this.state.pos)
    const type: TokenType = KEYWORDS[lexeme] || 'IDENTIFIER'

    return {
      type,
      lexeme,
      line: startLine,
      column: startColumn,
    }
  }

  private scanOperatorOrDelimiter(startLine: number, startColumn: number): Token {
    const char = this.advanceChar()

    // Two-character operators
    const next = this.peekChar()
    const twoChar = char + next

    const twoCharMap: Record<string, TokenType> = {
      '==': 'EQ',
      '!=': 'NEQ',
      '<=': 'LTE',
      '>=': 'GTE',
      '&&': 'AND',
      '||': 'OR',
      '++': 'INCREMENT',
      '--': 'DECREMENT',
      '+=': 'PLUS_ASSIGN',
      '-=': 'MINUS_ASSIGN',
      '*=': 'STAR_ASSIGN',
      '/=': 'SLASH_ASSIGN',
      '%=': 'PERCENT_ASSIGN',
    }

    if (twoCharMap[twoChar]) {
      this.advanceChar()
      return {
        type: twoCharMap[twoChar],
        lexeme: twoChar,
        line: startLine,
        column: startColumn,
      }
    }

    // Single-character operators and delimiters
    const singleCharMap: Record<string, TokenType> = {
      '+': 'PLUS',
      '-': 'MINUS',
      '*': 'STAR',
      '/': 'SLASH',
      '%': 'PERCENT',
      '=': 'ASSIGN',
      '<': 'LT',
      '>': 'GT',
      '!': 'NOT',
      '(': 'LPAREN',
      ')': 'RPAREN',
      '{': 'LBRACE',
      '}': 'RBRACE',
      '[': 'LBRACKET',
      ']': 'RBRACKET',
      ';': 'SEMICOLON',
      ',': 'COMMA',
      ':': 'COLON',
      '?': 'QUESTION',
    }

    const type = singleCharMap[char] || 'IDENTIFIER'

    return {
      type,
      lexeme: char,
      line: startLine,
      column: startColumn,
    }
  }

  private isLetter(char: string): boolean {
    return (char >= 'a' && char <= 'z') || (char >= 'A' && char <= 'Z')
  }

  private isDigit(char: string): boolean {
    return char >= '0' && char <= '9'
  }

  private isDigitOrSign(char: string): boolean {
    return this.isDigit(char) || char === '+' || char === '-'
  }

  private unescapeChar(char: string): string {
    const unescapeMap: Record<string, string> = {
      n: '\n',
      t: '\t',
      r: '\r',
      '\\': '\\',
      '"': '"',
      "'": "'",
      '0': '\0',
    }
    return unescapeMap[char] || char
  }
}

export function lex(input: string): Token[] {
  return new Lexer(input).tokenize()
}
