import { TraceProvider } from './ui/context/TraceContext'
import { CodeEditor } from './ui/components/CodeEditor'
import { ControlBar } from './ui/components/ControlBar'
import { StepScrubber } from './ui/components/StepScrubber'
import { VariablesPanel } from './ui/components/VariablesPanel'
import { CallStackPanel } from './ui/components/CallStackPanel'
import { OutputConsole } from './ui/components/OutputConsole'
import { ErrorBanner } from './ui/components/ErrorBanner'
import { usePlayback } from './ui/hooks/usePlayback'
import './App.css'

function AppContent() {
  // Use the playback hook to auto-advance steps
  usePlayback()

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>C Programming Learning Tool</h1>
        <p>Write C, execute step-by-step, debug with ease</p>
      </header>

      <ErrorBanner />

      <ControlBar />
      <StepScrubber />

      <div className="app-main">
        <div className="editor-section">
          <CodeEditor />
        </div>

        <div className="inspector-section">
          <div className="inspector-top">
            <VariablesPanel />
            <CallStackPanel />
          </div>
          <div className="inspector-bottom">
            <OutputConsole />
          </div>
        </div>
      </div>
    </div>
  )
}

function App() {
  return (
    <TraceProvider>
      <AppContent />
    </TraceProvider>
  )
}

export default App
