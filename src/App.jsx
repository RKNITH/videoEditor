import { Toaster } from 'react-hot-toast'
import { useState } from 'react'
import {
  Film, Library, Settings, ChevronLeft, ChevronRight,
  ChevronDown, ChevronUp, LayoutPanelLeft, Sliders,
} from 'lucide-react'
import DropZone from './components/DropZone'
import PreviewPlayer from './components/PreviewPlayer'
import Timeline from './components/Timeline'
import Inspector from './components/Inspector'
import RenderButton from './components/RenderButton'
import { useEditorStore } from './store/editorStore'

function Logo() {
  return (
    <div className="flex items-center gap-2 px-3 py-2 flex-shrink-0">
      <div className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0" style={{ background: '#e8ff47' }}>
        <svg viewBox="0 0 14 14" fill="none" width="12" height="12">
          <polygon points="4,2 12,7 4,12" fill="#000" />
        </svg>
      </div>
      <span className="text-sm font-bold tracking-tight hidden sm:block" style={{ color: '#f0f0f0' }}>
        VideoStudio
      </span>
    </div>
  )
}

function StatusBar() {
  const { mediaFiles, tracks } = useEditorStore()
  const clips = tracks.flatMap(t => t.clips)
  const sabOk = typeof SharedArrayBuffer !== 'undefined'
  return (
    <div
      className="flex items-center gap-2 px-3 py-1 text-xs font-mono border-t flex-shrink-0 overflow-hidden"
      style={{ background: '#080808', borderColor: '#1a1a1a', color: '#555' }}
    >
      <span style={{ color: '#47b8ff' }}>{mediaFiles.length} files</span>
      <span>·</span>
      <span style={{ color: '#47ffb8' }}>{clips.length} clips</span>
      <span className="hidden sm:inline">·</span>
      <span className="hidden sm:inline" style={{ color: sabOk ? '#47ffb8' : '#ff4747' }}>
        SAB {sabOk ? '✓' : '✗'}
      </span>
      <div className="flex-1" />
      <span className="hidden md:inline" style={{ color: '#333' }}>FFmpeg.wasm</span>
    </div>
  )
}

// ─── Mobile tab bar ────────────────────────────────────────────────
const MOBILE_TABS = [
  { id: 'media',     icon: Library,         label: 'Media' },
  { id: 'preview',   icon: Film,            label: 'Preview' },
  { id: 'inspector', icon: Sliders,         label: 'Tools' },
]

export default function App() {
  // Desktop panel collapse
  const [leftCollapsed,  setLeftCollapsed]  = useState(false)
  const [rightCollapsed, setRightCollapsed] = useState(false)
  const [timelineOpen,   setTimelineOpen]   = useState(true)

  // Mobile active tab
  const [mobileTab, setMobileTab] = useState('preview')

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: '100dvh', background: '#080808', fontFamily: 'Syne, sans-serif' }}>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#161616',
            color: '#f0f0f0',
            border: '1px solid #252525',
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: '11px',
            maxWidth: '320px',
          },
        }}
      />

      {/* ── Top bar ── */}
      <div
        className="flex items-center border-b flex-shrink-0"
        style={{ borderColor: '#1a1a1a', background: '#0a0a0a', minHeight: 44 }}
      >
        <Logo />

        <div className="w-px h-5 mx-1 hidden sm:block" style={{ background: '#1a1a1a' }} />

        {/* Desktop collapse toggles */}
        <div className="hidden md:flex items-center gap-1 px-1">
          <button
            onClick={() => setLeftCollapsed(v => !v)}
            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-mono transition-colors hover:bg-white/5"
            style={{ color: leftCollapsed ? '#e8ff47' : '#555' }}
            title="Toggle media panel"
          >
            <LayoutPanelLeft size={12} />
            <span className="hidden lg:inline">Media</span>
          </button>
          <button
            onClick={() => setRightCollapsed(v => !v)}
            className="flex items-center gap-1 px-2 py-1 rounded text-xs font-mono transition-colors hover:bg-white/5"
            style={{ color: rightCollapsed ? '#e8ff47' : '#555' }}
            title="Toggle inspector"
          >
            <Sliders size={12} />
            <span className="hidden lg:inline">Inspector</span>
          </button>
        </div>

        <div className="flex-1" />

        {/* Render button */}
        <div className="px-2" style={{ width: 'clamp(160px, 22vw, 240px)' }}>
          <RenderButton />
        </div>
      </div>

      {/* ── DESKTOP layout (md+) ── */}
      <div className="hidden md:flex flex-1 overflow-hidden min-h-0">

        {/* Left – Media */}
        {!leftCollapsed && (
          <div
            className="flex flex-col border-r flex-shrink-0"
            style={{ width: 'clamp(180px,18vw,240px)', borderColor: '#1a1a1a', background: '#0a0a0a' }}
          >
            <div className="flex-1 overflow-hidden p-2.5">
              <DropZone />
            </div>
          </div>
        )}

        {/* Resize handle */}
        <button
          onClick={() => setLeftCollapsed(v => !v)}
          className="flex-shrink-0 flex items-center justify-center border-r hover:bg-white/5 transition-colors"
          style={{ width: 10, borderColor: '#1a1a1a', color: '#2a2a2a' }}
        >
          {leftCollapsed ? <ChevronRight size={8} /> : <ChevronLeft size={8} />}
        </button>

        {/* Center – Preview + Timeline */}
        <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
          {/* Preview */}
          <div className="flex-1 min-h-0 overflow-hidden">
            <PreviewPlayer />
          </div>

          {/* Timeline header */}
          <button
            className="flex items-center gap-2 px-3 border-t border-b transition-colors hover:bg-white/3 flex-shrink-0"
            style={{ height: 26, borderColor: '#1a1a1a', background: '#0d0d0d' }}
            onClick={() => setTimelineOpen(v => !v)}
          >
            <Film size={10} style={{ color: '#555' }} />
            <span className="text-xs font-mono uppercase tracking-widest" style={{ color: '#555' }}>Timeline</span>
            <div className="flex-1" />
            {timelineOpen
              ? <ChevronDown size={10} style={{ color: '#333' }} />
              : <ChevronUp size={10} style={{ color: '#333' }} />
            }
          </button>

          {/* Timeline panel */}
          {timelineOpen && (
            <div className="flex-shrink-0 overflow-hidden" style={{ height: 'clamp(180px,26vh,280px)' }}>
              <Timeline />
            </div>
          )}
        </div>

        {/* Resize handle */}
        <button
          onClick={() => setRightCollapsed(v => !v)}
          className="flex-shrink-0 flex items-center justify-center border-l hover:bg-white/5 transition-colors"
          style={{ width: 10, borderColor: '#1a1a1a', color: '#2a2a2a' }}
        >
          {rightCollapsed ? <ChevronLeft size={8} /> : <ChevronRight size={8} />}
        </button>

        {/* Right – Inspector */}
        {!rightCollapsed && (
          <div
            className="flex-shrink-0 border-l flex flex-col overflow-hidden"
            style={{ width: 'clamp(180px,18vw,240px)', borderColor: '#1a1a1a' }}
          >
            <div
              className="flex items-center gap-2 px-3 py-2 border-b flex-shrink-0"
              style={{ background: '#0d0d0d', borderColor: '#1a1a1a' }}
            >
              <Settings size={10} style={{ color: '#555' }} />
              <span className="text-xs font-mono uppercase tracking-widest" style={{ color: '#555' }}>Inspector</span>
            </div>
            <div className="flex-1 overflow-y-auto min-h-0">
              <Inspector />
            </div>
          </div>
        )}
      </div>

      {/* ── MOBILE layout (< md) ── */}
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden md:hidden">
        {/* Tab content */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {mobileTab === 'preview' && (
            <div className="flex flex-col h-full">
              <div className="flex-1 min-h-0 overflow-hidden">
                <PreviewPlayer />
              </div>
              {/* Collapsible timeline on mobile */}
              <button
                className="flex items-center gap-2 px-3 border-t border-b flex-shrink-0 transition-colors"
                style={{ height: 26, borderColor: '#1a1a1a', background: '#0d0d0d' }}
                onClick={() => setTimelineOpen(v => !v)}
              >
                <Film size={10} style={{ color: '#555' }} />
                <span className="text-xs font-mono uppercase tracking-widest" style={{ color: '#555' }}>Timeline</span>
                <div className="flex-1" />
                {timelineOpen ? <ChevronDown size={10} style={{ color: '#333' }} /> : <ChevronUp size={10} style={{ color: '#333' }} />}
              </button>
              {timelineOpen && (
                <div className="flex-shrink-0 overflow-hidden" style={{ height: 200 }}>
                  <Timeline />
                </div>
              )}
            </div>
          )}

          {mobileTab === 'media' && (
            <div className="h-full overflow-hidden p-3" style={{ background: '#0a0a0a' }}>
              <DropZone />
            </div>
          )}

          {mobileTab === 'inspector' && (
            <div className="h-full overflow-y-auto" style={{ background: '#0a0a0a' }}>
              <Inspector />
            </div>
          )}
        </div>

        {/* Mobile bottom tab bar */}
        <div
          className="flex-shrink-0 flex items-center justify-around border-t"
          style={{ background: '#0a0a0a', borderColor: '#1a1a1a', paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {MOBILE_TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setMobileTab(tab.id)}
              className="flex-1 flex flex-col items-center gap-1 py-2.5 transition-colors"
              style={{ color: mobileTab === tab.id ? '#e8ff47' : '#555' }}
            >
              <tab.icon size={16} />
              <span className="text-xs font-mono" style={{ fontSize: 10 }}>{tab.label}</span>
              {mobileTab === tab.id && (
                <div className="absolute bottom-0 h-0.5 w-8 rounded-full" style={{ background: '#e8ff47' }} />
              )}
            </button>
          ))}
        </div>
      </div>

      <StatusBar />
    </div>
  )
}
