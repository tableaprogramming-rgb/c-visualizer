/**
 * Token types and Token interface for the C lexer.
 * Covers keywords, operators, literals, and special symbols needed for v1 scope.
 */

export type TokenType =
  // Keywords - types
  | 'INT_KW'
  | 'FLOAT_KW'
  | 'CHAR_KW'
  | 'DOUBLE_KW'
  | 'VOID_KW'
  // Keywords - control flow
  | 'IF'
  | 'ELSE'
  | 'SWITCH'
  | 'CASE'
  | 'DEFAULT'
  | 'BREAK'
  | 'CONTINUE'
  | 'FOR'
  | 'WHILE'
  | 'DO'
  | 'RETURN'
  // Identifiers and literals
  | 'IDENTIFIER'
  | 'INT_LITERAL'
  | 'FLOAT_LITERAL'
  | 'CHAR_LITERAL'
  | 'STRING_LITERAL'
  // Operators - arithmetic
  | 'PLUS'
  | 'MINUS'
  | 'STAR'
  | 'SLASH'
  | 'PERCENT'
  // Operators - assignment
  | 'ASSIGN'
  | 'PLUS_ASSIGN'
  | 'MINUS_ASSIGN'
  | 'STAR_ASSIGN'
  | 'SLASH_ASSIGN'
  | 'PERCENT_ASSIGN'
  // Operators - comparison
  | 'EQ'
  | 'NEQ'
  | 'LT'
  | 'GT'
  | 'LTE'
  | 'GTE'
  // Operators - logical
  | 'AND'
  | 'OR'
  | 'NOT'
  // Operators - increment/decrement
  | 'INCREMENT'
  | 'DECREMENT'
  // Delimiters
  | 'LPAREN'
  | 'RPAREN'
  | 'LBRACE'
  | 'RBRACE'
  | 'LBRACKET'
  | 'RBRACKET'
  | 'SEMICOLON'
  | 'COMMA'
  | 'COLON'
  | 'QUESTION'
  // Special
  | 'EOF'

export interface Token {
  type: TokenType
  lexeme: string
  value?: number | string // Parsed literal value (int, float, char code, string content)
  line: number
  column: number
}

// Helper: check if a token type is a keyword
export function isKeyword(type: TokenType): boolean {
  return /^(INT_KW|FLOAT_KW|CHAR_KW|DOUBLE_KW|VOID_KW|IF|ELSE|SWITCH|CASE|DEFAULT|BREAK|CONTINUE|FOR|WHILE|DO|RETURN)$/.test(
    type,
  )
}
