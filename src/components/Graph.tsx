import { useState } from 'react'
import { ReactFlow, Background, Controls, Handle, Position } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { ArrowRight, Plus, X } from 'lucide-react'
import type { Actions } from './App'
import { title, plain, newNote } from './data'
function Thought({ data }: { data: { color: string; label: string } }) {
  return (
    <div className="thought">
      <Handle type="target" position={Position.Left} />
      <span style={{ background: data.color }} />
      {data.label}
      <Handle type="source" position={Position.Right} />
    </div>
  )
}
const nodeTypes = { thought: Thought }
export default function Graph({ a }: { a: Actions }) {
  const [id, pick] = useState('')
  const notes = a.space.notes.filter((n) => !n.archived)
  const current = notes.find((n) => n.id === id)
  const nodes = notes.map((n, i) => {
    const ring = Math.floor(Math.sqrt(i))
    const angle = ((i - ring * ring) * Math.PI * 2) / (2 * ring + 1) + ring * 0.8
    return {
      id: n.id,
      type: 'thought',
      position: { x: Math.cos(angle) * ring * 255, y: Math.sin(angle) * ring * 138 },
      data: {
        label: title(n),
        color: a.space.collections.find((c) => c.id === n.collection)?.color || '#a6b5a0',
      },
      selected: id === n.id,
    }
  })
  const edges = notes.flatMap((n) =>
    n.links
      .filter((to) => notes.some((m) => m.id === to))
      .map((to) => ({
        id: n.id + '-' + to,
        source: n.id,
        target: to,
        type: 'straight',
        style: { stroke: id === n.id || id === to ? '#8b82c7' : '#98ab9b', strokeWidth: 2 },
      })),
  )
  return (
    <>
      <h1>Knowledge Graph</h1>
      <p className="mt-2 mb-6">
        Choose a note to see how it connects to others. Drag to move around, or pinch or scroll to
        zoom.
      </p>
      {notes.length < 2 ? (
        <div className="empty">
          Add at least two notes to start exploring.
          <button className="primary mx-auto mt-4" onClick={() => a.create(newNote(), true)}>
            New note
          </button>
        </div>
      ) : (
        <div className="graph">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            minZoom={0.1}
            nodesDraggable={false}
            nodesConnectable={false}
            onNodeClick={(_, n) => pick(n.id)}
            onPaneClick={() => pick('')}
          >
            <Background />
            <Controls showInteractive={false} />
          </ReactFlow>
          {current && (
            <div key={current.id} className="card preview">
              <div className="row">
                <h3>{title(current)}</h3>
                <button className="icon" title="Close preview" onClick={() => pick('')}>
                  <X />
                </button>
              </div>
              <p className="mt-2 line-clamp-3">{plain(current)}</p>
              <div className="row wrap my-4">
                <button className="primary" onClick={() => a.open(current)}>
                  Open note
                </button>
                <button onClick={() => a.show({ kind: 'Connect note', id })}>
                  <Plus />
                  Connect
                </button>
              </div>
              {notes
                .filter((m) => m.links.includes(id) || current.links.includes(m.id))
                .map((m) => (
                  <button className="choice" key={m.id} onClick={() => pick(m.id)}>
                    {title(m)}
                    <ArrowRight />
                  </button>
                ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}
