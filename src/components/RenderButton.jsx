import { useState } from 'react'
import { Download, Loader2, Zap, AlertCircle } from 'lucide-react'
import { useEditorStore } from '../store/editorStore'
import { useFFmpeg } from '../hooks/useFFmpeg'
import toast from 'react-hot-toast'

export default function RenderButton() {
  const { load, loaded, loading, render } = useFFmpeg()
  const {
    tracks, filters, watermark,
    musicVolume, videoVolume, muteVideo,
    outputFormat, outputQuality,
    renderProgress, isRendering,
  } = useEditorStore()

  const handleRender = async () => {
    if (!loaded) {
      await load()
      return
    }

    const result = await render({
      tracks,
      filters,
      watermark,
      musicVolume,
      videoVolume,
      muteVideo,
      outputFormat,
      outputQuality,
    })

    if (result) {
      // Trigger download
      const a = document.createElement('a')
      a.href = result.url
      a.download = `studio-export-${Date.now()}.${result.format}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(result.url), 10000)
    }
  }

  if (isRendering) {
    return (
      <div className="flex flex-col gap-2 w-full">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono" style={{ color: '#888' }}>RENDERING...</span>
          <span className="text-xs font-mono" style={{ color: '#e8ff47' }}>{renderProgress}%</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: '#1a1a1a' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${renderProgress}%`,
              background: 'linear-gradient(90deg, #e8ff47, #b8cc2e)',
              boxShadow: '0 0 8px #e8ff4780',
            }}
          />
        </div>
        <button
          disabled
          className="w-full py-2.5 rounded-lg text-sm font-mono font-semibold flex items-center justify-center gap-2 render-active"
          style={{
            background: '#161616',
            color: '#e8ff47',
            border: '1px solid #e8ff4744',
            cursor: 'not-allowed',
          }}
        >
          <Loader2 size={14} className="animate-spin" />
          Processing {outputFormat.toUpperCase()}...
        </button>
      </div>
    )
  }

  if (!loaded) {
    return (
      <button
        onClick={handleRender}
        disabled={loading}
        className="w-full py-2.5 rounded-lg text-sm font-mono font-semibold flex items-center justify-center gap-2 transition-all"
        style={{
          background: loading ? '#161616' : '#1a2a0a',
          color: loading ? '#888' : '#e8ff47',
          border: `1px solid ${loading ? '#252525' : '#e8ff4744'}`,
          cursor: loading ? 'not-allowed' : 'pointer',
        }}
      >
        {loading ? (
          <>
            <Loader2 size={14} className="animate-spin" />
            Loading Engine...
          </>
        ) : (
          <>
            <Zap size={14} />
            Initialize FFmpeg
          </>
        )}
      </button>
    )
  }

  return (
    <button
      onClick={handleRender}
      className="w-full py-2.5 rounded-lg text-sm font-mono font-semibold flex items-center justify-center gap-2 transition-all active:scale-95"
      style={{
        background: 'linear-gradient(135deg, #e8ff47, #b8cc2e)',
        color: '#000',
        cursor: 'pointer',
        boxShadow: '0 0 20px #e8ff4740',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = '0 0 30px #e8ff4780'
        e.currentTarget.style.transform = 'translateY(-1px)'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = '0 0 20px #e8ff4740'
        e.currentTarget.style.transform = 'translateY(0)'
      }}
    >
      <Download size={14} />
      Render & Download {outputFormat.toUpperCase()}
    </button>
  )
}
