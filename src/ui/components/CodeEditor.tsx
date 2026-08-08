import CodeMirror from '@uiw/react-codemirror'
import { cpp } from '@codemirror/lang-cpp'
import { useTrace } from '../context/TraceContext'
import '../styles/CodeEditor.css'

export function CodeEditor() {
  const { source, setSource, hasTrace } = useTrace()

  return (
    <div className="code-editor">
      <CodeMirror
        value={source}
        onChange={setSource}
        extensions={[cpp()]}
        theme="dark"
        readOnly={hasTrace}
        basicSetup={{ lineNumbers: true }}
        className="editor-input"
      />
    </div>
  )
}
