/**
 * Abstract Syntax Tree (AST) node types for C.
 * Organized by category: Expression nodes for Milestone 1.
 * Statement and Declaration nodes will be added in later milestones.
 */

import type { CType } from './types'

// ============================================================================
// EXPRESSIONS (Milestone 1)
// ============================================================================

export type Expression =
  | IntLiteral
  | FloatLiteral
  | CharLiteral
  | StringLiteral
  | Identifier
  | BinaryExpr
  | UnaryExpr
  | CallExpr
  | ArrayAccessExpr
  | PostfixExpr
  | TernaryExpr
  | CastExpr

export interface IntLiteral {
  kind: 'IntLiteral'
  value: number
  line: number
}

export interface FloatLiteral {
  kind: 'FloatLiteral'
  value: number
  line: number
}

export interface CharLiteral {
  kind: 'CharLiteral'
  value: number
  line: number
}

export interface StringLiteral {
  kind: 'StringLiteral'
  value: string
  line: number
}

export interface Identifier {
  kind: 'Identifier'
  name: string
  line: number
}

export type BinaryOp = '+' | '-' | '*' | '/' | '%' | '==' | '!=' | '<' | '>' | '<=' | '>=' | '&&' | '||'

export interface BinaryExpr {
  kind: 'BinaryExpr'
  operator: BinaryOp
  left: Expression
  right: Expression
  line: number
}

export type UnaryOp = '-' | '!' | '++' | '--'

export interface UnaryExpr {
  kind: 'UnaryExpr'
  operator: UnaryOp
  operand: Expression
  isPrefix: boolean // true for ++x, false for x++
  line: number
}

export interface CallExpr {
  kind: 'CallExpr'
  callee: Identifier
  args: Expression[]
  line: number
}

export interface ArrayAccessExpr {
  kind: 'ArrayAccessExpr'
  array: Expression
  index: Expression
  line: number
}

export interface PostfixExpr {
  kind: 'PostfixExpr'
  operand: Expression
  operator: '++' | '--'
  line: number
}

export interface TernaryExpr {
  kind: 'TernaryExpr'
  condition: Expression
  consequent: Expression
  alternate: Expression
  line: number
}

export interface CastExpr {
  kind: 'CastExpr'
  targetType: CType
  operand: Expression
  line: number
}

// ============================================================================
// STATEMENTS (Placeholders for later milestones)
// ============================================================================

export type Statement = ExprStmt | VarDeclStmt | BlockStmt | IfStmt | ForStmt | WhileStmt | DoWhileStmt | SwitchStmt | ReturnStmt | BreakStmt | ContinueStmt

export interface ExprStmt {
  kind: 'ExprStmt'
  expression: Expression
  line: number
}

export interface VarDeclStmt {
  kind: 'VarDeclStmt'
  declType: CType
  declarators: { name: string; arraySize?: number; initializer?: Expression | Expression[] }[]
  line: number
}

export interface BlockStmt {
  kind: 'BlockStmt'
  statements: Statement[]
  line: number
}

export interface IfStmt {
  kind: 'IfStmt'
  condition: Expression
  thenBranch: Statement
  elseBranch?: Statement
  line: number
}

export interface ForStmt {
  kind: 'ForStmt'
  init?: Statement
  condition?: Expression
  update?: Expression
  body: Statement
  line: number
}

export interface WhileStmt {
  kind: 'WhileStmt'
  condition: Expression
  body: Statement
  line: number
}

export interface DoWhileStmt {
  kind: 'DoWhileStmt'
  body: Statement
  condition: Expression
  line: number
}

export interface SwitchStmt {
  kind: 'SwitchStmt'
  expression: Expression
  cases: CaseClause[]
  line: number
}

export interface CaseClause {
  label: Expression | 'default' // 'default' for default case
  statements: Statement[]
  line: number
}

export interface ReturnStmt {
  kind: 'ReturnStmt'
  value?: Expression
  line: number
}

export interface BreakStmt {
  kind: 'BreakStmt'
  line: number
}

export interface ContinueStmt {
  kind: 'ContinueStmt'
  line: number
}

// ============================================================================
// DECLARATIONS (Placeholder for later milestones)
// ============================================================================

export interface FunctionDecl {
  kind: 'FunctionDecl'
  name: string
  returnType: CType
  params: { name: string; type: CType; arraySize?: number }[]
  body: BlockStmt
  line: number
}

export interface Program {
  kind: 'Program'
  functions: FunctionDecl[]
}
