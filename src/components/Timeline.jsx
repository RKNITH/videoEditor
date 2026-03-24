import { useRef, useCallback, useState } from 'react'
import { Scissors, Trash2, Lock, ChevronDown, ChevronRight } from 'lucide-react'
import { useEditorStore } from '../store/editorStore'

const RULER_HEIGHT = 28
const TRACK_HEIGHT = 52
const TRACK_LABEL_WIDTH = 120

function formatTime(s) {
  const m = Math.floor(s / 60)
  const sec = (s % 60).toFixed(1)
  return `${m}:${sec.toString().padStart(4, '0')}`
}

export default function Timeline() {
  const {
    tracks, currentTime, duration, zoomLevel,
    setCurrentTime, selectedClipId, selectClip,
    removeClip, updateClip, setZoomLevel,
  } = useEditorStore()

  const timelineRef = useRef(null)
  const [collapsedTracks, setCollapsedTracks] = useState(new Set())

  const pxPerSec = 60 * zoomLevel
  const totalWidth = Math.max(duration * pxPerSec, 800)

  const timeToX = (t) => t * pxPerSec
  const xToTime = (x) => x / pxPerSec

  const handleRulerClick = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const t = Math.max(0, Math.min(xToTime(x), duration))
    setCurrentTime(t)
  }, [duration, pxPerSec])

  const toggleTrack = (trackId) => {
    setCollapsedTracks(prev => {
      const next = new Set(prev)
      if (next.has(trackId)) next.delete(trackId)
      else next.add(trackId)
      return next
    })
  }

  // Clip drag
  const dragState = useRef(null)

  const onClipMouseDown = useCallback((e, clip, trackId) => {
    e.stopPropagation()
    selectClip(clip.id)
    const startX = e.clientX
    const startTime = clip.startTime
    dragState.current = { clip, trackId, startX, startTime }

    const onMove = (ev) => {
      if (!dragState.current) return
      const dx = ev.clientX - dragState.current.startX
      const dt = dx / pxPerSec
      const newStart = Math.max(0, dragState.current.startTime + dt)
      updateClip(clip.id, { startTime: newStart })
    }

    const onUp = () => {
      dragState.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [pxPerSec, selectClip, updateClip])

  // Trim handles
  const onTrimMouseDown = useCallback((e, clip, side) => {
    e.stopPropagation()
    const startX = e.clientX
    const startTrimStart = clip.trimStart
    const startTrimEnd = clip.trimEnd
    const startTime = clip.startTime

    const onMove = (ev) => {
      const dx = ev.clientX - startX
      const dt = dx / pxPerSec
      if (side === 'left') {
        const newTrimStart = Math.max(0, Math.min(startTrimStart + dt, startTrimEnd - 0.1))
        const newStart = startTime + (newTrimStart - startTrimStart)
        updateClip(clip.id, {
          trimStart: newTrimStart,
          startTime: Math.max(0, newStart),
          duration: startTrimEnd - newTrimStart,
        })
      } else {
        const newTrimEnd = Math.max(startTrimStart + 0.1, startTrimEnd + dt)
        updateClip(clip.id, {
          trimEnd: newTrimEnd,
          duration: newTrimEnd - startTrimStart,
        })
      }
    }

    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [pxPerSec, updateClip])

  const colorMap = {
    video: { bg: '#1a3a4a', border: '#47b8ff44', text: '#47b8ff' },
    audio: { bg: '#1a4a2a', border: '#47ffb844', text: '#47ffb8' },
    image: { bg: '#3a3a1a', border: '#e8ff4744', text: '#e8ff47' },
    music: { bg: '#3a1a3a', border: '#ff47ff44', text: '#ff47ff' },
  }

  return (
    <div className="flex flex-col h-full" style={{ background: '#0a0a0a' }}>
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-3 py-2 border-b" style={{ borderColor: '#1a1a1a' }}>
        <span className="text-xs font-mono" style={{ color: '#555' }}>TIMELINE</span>
        <div className="flex-1" />
        <span className="text-xs font-mono" style={{ color: '#e8ff47' }}>
          {formatTime(currentTime)}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono" style={{ color: '#555' }}>ZOOM</span>
          <input
            type="range"
            min="0.3"
            max="5"
            step="0.1"
            value={zoomLevel}
            onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
            className="w-20"
          />
          <span className="text-xs font-mono w-8" style={{ color: '#888' }}>{zoomLevel.toFixed(1)}x</span>
        </div>
        <button
          className="px-2 py-1 rounded text-xs font-mono transition-colors"
          style={{ color: '#ff4747', border: '1px solid #ff474733' }}
          onClick={() => {
            if (selectedClipId) removeClip(selectedClipId)
          }}
          title="Delete selected clip"
        >
          <Trash2 size={12} />
        </button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Track labels */}
        <div
          className="flex-shrink-0 flex flex-col border-r"
          style={{ width: TRACK_LABEL_WIDTH, borderColor: '#1a1a1a', background: '#0d0d0d' }}
        >
          {/* Ruler spacer */}
          <div style={{ height: RULER_HEIGHT, borderBottom: '1px solid #1a1a1a' }} />
          {tracks.map(track => (
            <div
              key={track.id}
              className="flex items-center gap-1 px-2 border-b"
              style={{
                height: collapsedTracks.has(track.id) ? 24 : TRACK_HEIGHT,
                borderColor: '#1a1a1a',
                minHeight: 24,
              }}
            >
              <button
                onClick={() => toggleTrack(track.id)}
                style={{ color: '#555' }}
              >
                {collapsedTracks.has(track.id)
                  ? <ChevronRight size={10} />
                  : <ChevronDown size={10} />
                }
              </button>
              <span className="text-xs truncate font-mono" style={{ color: '#666', fontSize: 10 }}>
                {track.label}
              </span>
            </div>
          ))}
        </div>

        {/* Scrollable timeline area */}
        <div className="flex-1 overflow-x-auto overflow-y-hidden relative" ref={timelineRef}>
          <div style={{ width: totalWidth + 40, position: 'relative' }}>
            {/* Ruler */}
            <div
              className="sticky top-0 cursor-pointer select-none"
              style={{ height: RULER_HEIGHT, background: '#0d0d0d', borderBottom: '1px solid #1a1a1a', zIndex: 10 }}
              onClick={handleRulerClick}
            >
              {Array.from({ length: Math.ceil(duration) + 1 }, (_, i) => (
                <div key={i} style={{ position: 'absolute', left: timeToX(i), top: 0, bottom: 0 }}>
                  <div style={{ position: 'absolute', bottom: 0, left: 0, width: 1, height: 8, background: '#333' }} />
                  <span
                    className="absolute font-mono"
                    style={{ left: 4, top: 8, fontSize: 9, color: '#555', whiteSpace: 'nowrap' }}
                  >
                    {i}s
                  </span>
                </div>
              ))}
              {/* Half-second marks */}
              {zoomLevel >= 1.5 && Array.from({ length: Math.ceil(duration * 2) + 1 }, (_, i) => {
                if (i % 2 === 0) return null
                return (
                  <div key={`h${i}`} style={{ position: 'absolute', left: timeToX(i * 0.5), bottom: 0, width: 1, height: 4, background: '#2a2a2a' }} />
                )
              })}
            </div>

            {/* Tracks */}
            {tracks.map(track => {
              const isCollapsed = collapsedTracks.has(track.id)
              const colors = colorMap[track.type] || colorMap.video
              return (
                <div
                  key={track.id}
                  className="relative border-b"
                  style={{
                    height: isCollapsed ? 24 : TRACK_HEIGHT,
                    borderColor: '#1a1a1a',
                    background: '#0a0a0a',
                  }}
                >
                  {/* Track grid lines */}
                  {!isCollapsed && Array.from({ length: Math.ceil(duration) + 1 }, (_, i) => (
                    <div
                      key={i}
                      style={{
                        position: 'absolute',
                        left: timeToX(i),
                        top: 0,
                        bottom: 0,
                        width: 1,
                        background: '#151515',
                      }}
                    />
                  ))}

                  {/* Clips */}
                  {!isCollapsed && track.clips.map(clip => {
                    const left = timeToX(clip.startTime)
                    const width = Math.max(timeToX(clip.duration), 20)
                    const isSelected = selectedClipId === clip.id

                    return (
                      <div
                        key={clip.id}
                        style={{
                          position: 'absolute',
                          left,
                          width,
                          top: 4,
                          bottom: 4,
                          background: colors.bg,
                          border: `1px solid ${isSelected ? colors.text : colors.border}`,
                          borderRadius: 3,
                          cursor: 'grab',
                          display: 'flex',
                          alignItems: 'center',
                          padding: '0 6px',
                          fontSize: 10,
                          fontFamily: 'JetBrains Mono, monospace',
                          color: colors.text,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          boxShadow: isSelected ? `0 0 8px ${colors.text}40` : 'none',
                          zIndex: isSelected ? 5 : 1,
                        }}
                        onMouseDown={(e) => onClipMouseDown(e, clip, track.id)}
                      >
                        {/* Left trim handle */}
                        <div
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            bottom: 0,
                            width: 6,
                            cursor: 'ew-resize',
                            background: `${colors.text}40`,
                            borderRadius: '3px 0 0 3px',
                          }}
                          onMouseDown={(e) => onTrimMouseDown(e, clip, 'left')}
                        />

                        <span style={{ marginLeft: 6, opacity: 0.9 }}>
                          {clip.name.length > 12 ? clip.name.substring(0, 12) + '…' : clip.name}
                        </span>

                        {/* Waveform effect for audio */}
                        {(track.type === 'audio' || track.type === 'music') && (
                          <div className="ml-2 flex items-center gap-px h-full" style={{ opacity: 0.4 }}>
                            {Array.from({ length: Math.min(Math.floor(width / 4), 40) }, (_, i) => (
                              <div
                                key={i}
                                className="waveform-bar"
                                style={{
                                  height: `${20 + Math.sin(i * 0.8) * 15}%`,
                                  color: colors.text,
                                }}
                              />
                            ))}
                          </div>
                        )}

                        {/* Right trim handle */}
                        <div
                          style={{
                            position: 'absolute',
                            right: 0,
                            top: 0,
                            bottom: 0,
                            width: 6,
                            cursor: 'ew-resize',
                            background: `${colors.text}40`,
                            borderRadius: '0 3px 3px 0',
                          }}
                          onMouseDown={(e) => onTrimMouseDown(e, clip, 'right')}
                        />
                      </div>
                    )
                  })}
                </div>
              )
            })}

            {/* Playhead */}
            <div
              className="playhead"
              style={{
                left: timeToX(currentTime),
                top: 0,
                bottom: 0,
                position: 'absolute',
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
