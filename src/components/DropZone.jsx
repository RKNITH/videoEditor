import { useCallback, useState, useRef } from 'react'
import { Upload, Film, Music, Image, X, Play } from 'lucide-react'
import { useEditorStore } from '../store/editorStore'
import toast from 'react-hot-toast'

let mediaIdCounter = 0
const nextMediaId = () => `media_${++mediaIdCounter}`

function getMediaType(file) {
  if (file.type.startsWith('video/')) return 'video'
  if (file.type.startsWith('audio/')) return 'audio'
  if (file.type.startsWith('image/')) return 'image'
  return 'video'
}

function getMediaDuration(file, type) {
  return new Promise((resolve) => {
    if (type === 'image') return resolve(5)
    const el = type === 'audio' ? document.createElement('audio') : document.createElement('video')
    el.preload = 'metadata'
    const url = URL.createObjectURL(file)
    el.src = url
    el.onloadedmetadata = () => {
      resolve(el.duration || 5)
      URL.revokeObjectURL(url)
    }
    el.onerror = () => resolve(5)
  })
}

function MediaIcon({ type, size = 16 }) {
  if (type === 'video') return <Film size={size} />
  if (type === 'audio') return <Music size={size} />
  return <Image size={size} />
}

function formatDuration(s) {
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}

export default function DropZone() {
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef(null)
  const { mediaFiles, addMediaFile, removeMediaFile, addClipToTrack, tracks } = useEditorStore()

  const processFiles = useCallback(async (files) => {
    for (const file of files) {
      const type = getMediaType(file)
      const duration = await getMediaDuration(file, type)
      const url = URL.createObjectURL(file)

      const mediaFile = {
        id: nextMediaId(),
        name: file.name,
        type,
        duration,
        url,
        size: file.size,
        file,
      }

      addMediaFile(mediaFile)

      // Auto-add to appropriate track
      const trackType = type === 'audio' ? 'audio-1' : type === 'image' ? 'image-1' : 'video-1'
      addClipToTrack(trackType, mediaFile)

      toast.success(`Added: ${file.name}`, {
        style: { background: '#161616', color: '#f0f0f0', border: '1px solid #e8ff4740' },
        icon: '✓',
      })
    }
  }, [addMediaFile, addClipToTrack])

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files)
    if (files.length) processFiles(files)
  }, [processFiles])

  const onDragOver = (e) => { e.preventDefault(); setIsDragging(true) }
  const onDragLeave = () => setIsDragging(false)

  const onFileInput = (e) => {
    const files = Array.from(e.target.files)
    if (files.length) processFiles(files)
  }

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Drop zone */}
      <div
        className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all duration-200 ${
          isDragging ? 'drop-zone-active' : 'border-[#252525] hover:border-[#e8ff4744]'
        }`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => fileInputRef.current?.click()}
        style={{ background: isDragging ? undefined : '#0d0d0d' }}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="video/*,audio/*,image/*"
          className="hidden"
          onChange={onFileInput}
        />
        <Upload size={24} className="mx-auto mb-2" style={{ color: isDragging ? '#e8ff47' : '#444' }} />
        <p className="text-xs font-mono" style={{ color: isDragging ? '#e8ff47' : '#666' }}>
          Drop files here
        </p>
        <p className="text-xs mt-1" style={{ color: '#444' }}>
          Video · Audio · Image
        </p>
      </div>

      {/* Media library */}
      <div className="flex-1 overflow-y-auto space-y-1 min-h-0">
        {mediaFiles.length === 0 && (
          <div className="text-center py-6">
            <p className="text-xs font-mono" style={{ color: '#444' }}>No media yet</p>
          </div>
        )}
        {mediaFiles.map(file => (
          <MediaItem
            key={file.id}
            file={file}
            onRemove={() => removeMediaFile(file.id)}
            onAddToTrack={(trackId) => addClipToTrack(trackId, file)}
            tracks={tracks}
          />
        ))}
      </div>
    </div>
  )
}

function MediaItem({ file, onRemove, onAddToTrack, tracks }) {
  const [showMenu, setShowMenu] = useState(false)
  const colorMap = { video: '#47b8ff', audio: '#47ffb8', image: '#e8ff47' }
  const color = colorMap[file.type] || '#888'

  return (
    <div
      className="group relative rounded p-2 flex items-center gap-2 cursor-pointer transition-colors"
      style={{ background: '#111', border: '1px solid #1a1a1a' }}
      onMouseEnter={() => {}}
    >
      {/* Thumbnail / Icon */}
      <div
        className="w-8 h-8 rounded flex items-center justify-center flex-shrink-0"
        style={{ background: `${color}18`, color }}
      >
        {file.type === 'image' && file.url ? (
          <img src={file.url} alt="" className="w-full h-full object-cover rounded" />
        ) : (
          <MediaIcon type={file.type} size={14} />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-xs truncate" style={{ color: '#ccc' }}>{file.name}</p>
        <p className="text-xs font-mono" style={{ color: '#555' }}>
          {file.type} · {formatDuration(file.duration)}
        </p>
      </div>

      {/* Actions */}
      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          className="w-6 h-6 rounded flex items-center justify-center transition-colors"
          style={{ color: '#e8ff47' }}
          onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu) }}
          title="Add to track"
        >
          <Play size={10} />
        </button>
        <button
          className="w-6 h-6 rounded flex items-center justify-center transition-colors"
          style={{ color: '#ff4747' }}
          onClick={(e) => { e.stopPropagation(); onRemove() }}
          title="Remove"
        >
          <X size={10} />
        </button>
      </div>

      {/* Track picker dropdown */}
      {showMenu && (
        <div
          className="absolute right-0 top-full mt-1 rounded border z-50 py-1 min-w-36"
          style={{ background: '#1a1a1a', border: '1px solid #333', zIndex: 100 }}
        >
          <p className="text-xs px-2 py-1 font-mono" style={{ color: '#666' }}>Add to track:</p>
          {tracks.filter(t => t.type === file.type || (file.type === 'audio' && t.type === 'music')).map(track => (
            <button
              key={track.id}
              className="w-full text-left text-xs px-2 py-1.5 hover:bg-white/5 transition-colors"
              style={{ color: '#ccc' }}
              onClick={() => { onAddToTrack(track.id); setShowMenu(false) }}
            >
              {track.label}
            </button>
          ))}
          <button
            className="w-full text-left text-xs px-2 py-1.5 hover:bg-white/5 transition-colors"
            style={{ color: '#666' }}
            onClick={() => setShowMenu(false)}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
