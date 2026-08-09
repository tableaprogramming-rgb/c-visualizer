import { useEffect, useRef, useMemo } from 'react'
import type { ViewUpdate } from '@codemirror/view'
import CodeMirror from '@uiw/react-codemirror'
import { cpp } from '@codemirror/lang-cpp'
import { EditorView, Decoration } from '@codemirror/view'
import { StateField, StateEffect, RangeSet } from '@codemirror/state'
import { useTrace } from '../context/TraceContext'
import '../styles/CodeEditor.css'

// Create a state effect to update the current line
const setCurrentLineEffect = StateEffect.define<number | null>()

// Create a state field to track the current line with decorations
const currentLineField = StateField.define({
  create: () => RangeSet.empty,
  update(decorations: any, tr: any) {
    for (const e of tr.effects) {
      if (e.is(setCurrentLineEffect)) {
        const lineNum = e.value
        if (lineNum === null) {
          return RangeSet.empty
        }
        const line = tr.state.doc.line(lineNum + 1) // line numbers in doc are 1-indexed
        if (!line) return RangeSet.empty
        return RangeSet.of(
          Decoration.line({
            attributes: {
              style: 'background-color: rgba(255, 193, 7, 0.25); border-left: 4px solid #ffc107; padding-left: 4px;',
            },
          }).range(line.from)
        )
      }
    }
    return decorations
  },
  provide: (f: any) => EditorView.decorations.from(f),
})

export function CodeEditor() {
  const { source, setSource, hasTrace, runResult, currentStepIndex } = useTrace()
  const editorViewRef = useRef<EditorView | null>(null)

  const currentLine = useMemo(() => {
    if (!runResult || !runResult.steps || runResult.steps.length === 0) {
      return null
    }
    const step = runResult.steps[currentStepIndex]
    return step ? step.line : null
  }, [runResult, currentStepIndex])

  // Update the decoration when currentLine changes
  useEffect(() => {
    if (editorViewRef.current) {
      editorViewRef.current.dispatch({
        effects: setCurrentLineEffect.of(currentLine),
      })
    }
  }, [currentLine])

  const extensions = useMemo(() => [cpp(), currentLineField], [])

  return (
    <div className="code-editor">
      <CodeMirror
        value={source}
        onChange={setSource}
        extensions={extensions}
        theme="dark"
        readOnly={hasTrace}
        basicSetup={{ lineNumbers: true }}
        className="editor-input"
        onUpdate={(viewUpdate: ViewUpdate) => {
          editorViewRef.current = viewUpdate.view
        }}
      />
    </div>
  )
}
