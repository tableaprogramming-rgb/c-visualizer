import { useState } from 'react'
import { useTrace } from '../context/TraceContext'
import { samplePrograms } from '../samples/programs'
import '../styles/SampleProgramsMenu.css'

export function SampleProgramsMenu() {
  const { setSource, reset } = useTrace()
  const [isOpen, setIsOpen] = useState(false)

  const handleSelectProgram = (code: string) => {
    setSource(code)
    reset()
    setIsOpen(false)
  }

  return (
    <div className="sample-programs-menu">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="btn btn-secondary"
        title="Load example programs"
      >
        📚 Examples
      </button>

      {isOpen && (
        <div className="menu-dropdown">
          <div className="menu-header">Sample Programs</div>
          <div className="menu-items">
            {samplePrograms.map((program, idx) => (
              <div key={idx} className="menu-item">
                <button
                  onClick={() => handleSelectProgram(program.code)}
                  className="item-button"
                >
                  <div className="item-name">{program.name}</div>
                  <div className="item-description">{program.description}</div>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
