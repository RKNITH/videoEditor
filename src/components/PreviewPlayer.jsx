import { useRef, useEffect, useState, useCallback } from 'react'
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import { useEditorStore } from '../store/editorStore'

export default function PreviewPlayer() {
  const videoRef = useRef(null)
  const progressRef = useRef(null)
  const isSeekingRef = useRef(false)

  const {
    tracks, filters, watermark, muteVideo, videoVolume,
    isPlaying, setIsPlaying,
    currentTime, setCurrentTime,
  } = useEditorStore()

  const [localMute, setLocalMute] = useState(false)
  const [displayTime, setDisplayTime] = useState(0)

  const totalDur = useEditorStore(s => s.getTotalDuration()) || 0

  // Get the active video clip at a given timeline position
  const getActiveClip = useCallback((time) => {
    for (const track of tracks) {
      if (track.type !== 'video') continue
      for (const clip of track.clips) {
        if (time >= clip.startTime && time < clip.startTime + clip.duration) {
          return clip
        }
      }
    }
    return null
  }, [tracks])

  const activeClip = getActiveClip(currentTime)

  // -----------------------------------------------------------------
  // Load new video source when active clip changes
  // -----------------------------------------------------------------
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    if (!activeClip) {
      video.pause()
      video.removeAttribute('src')
      video.load()
      setIsPlaying(false)
      return
    }

    const alreadyLoaded = video.dataset.mediaId === activeClip.mediaId

    if (!alreadyLoaded) {
      video.pause()
      video.src = activeClip.url
      video.dataset.mediaId = activeClip.mediaId

      video.onloadedmetadata = () => {
        const vt = currentTime - activeClip.startTime + (activeClip.trimStart || 0)
        video.currentTime = Math.max(0, Math.min(vt, video.duration - 0.05))
        if (isPlaying) video.play().catch(() => {})
      }
    }
  }, [activeClip?.mediaId])  // only re-run when the clip itself changes

  // -----------------------------------------------------------------
  // Play / pause sync
  // -----------------------------------------------------------------
  useEffect(() => {
    const video = videoRef.current
    if (!video || !activeClip) return
    if (isPlaying) {
      video.play().catch(() => {})
    } else {
      video.pause()
    }
  }, [isPlaying])

  // -----------------------------------------------------------------
  // Volume / mute sync
  // -----------------------------------------------------------------
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = muteVideo || localMute
    video.volume = Math.min(1, Math.max(0, videoVolume / 100))
  }, [muteVideo, localMute, videoVolume])

  // -----------------------------------------------------------------
  // video timeupdate → update progress bar (direct DOM, no re-render)
  // -----------------------------------------------------------------
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const onTimeUpdate = () => {
      if (!activeClip || isSeekingRef.current) return
      const timelineTime = activeClip.startTime + (video.currentTime - (activeClip.trimStart || 0))
      setDisplayTime(timelineTime)
      // Update store so timeline playhead moves
      setCurrentTime(timelineTime)
      // Update progress bar directly (avoid re-render jank)
      if (progressRef.current && totalDur > 0) {
        progressRef.current.style.width = `${Math.min(100, (timelineTime / totalDur) * 100)}%`
      }
    }

    const onEnded = () => {
      setIsPlaying(false)
      setCurrentTime(0)
      setDisplayTime(0)
      if (progressRef.current) progressRef.current.style.width = '0%'
    }

    video.addEventListener('timeupdate', onTimeUpdate)
    video.addEventListener('ended', onEnded)
    return () => {
      video.removeEventListener('timeupdate', onTimeUpdate)
      video.removeEventListener('ended', onEnded)
    }
  }, [activeClip, totalDur])

  // -----------------------------------------------------------------
  // External seek (e.g. user clicked timeline ruler)
  // -----------------------------------------------------------------
  const prevCurrentTime = useRef(currentTime)
  useEffect(() => {
    const video = videoRef.current
    if (!video || !activeClip) return
    const diff = Math.abs(currentTime - prevCurrentTime.current)
    prevCurrentTime.current = currentTime
    // Only respond to large external jumps (not our own timeupdate writes)
    if (diff > 0.5) {
      const vt = currentTime - activeClip.startTime + (activeClip.trimStart || 0)
      isSeekingRef.current = true
      video.currentTime = Math.max(0, Math.min(vt, video.duration || 9999))
      setTimeout(() => { isSeekingRef.current = false }, 200)
      setDisplayTime(currentTime)
      if (progressRef.current && totalDur > 0) {
        progressRef.current.style.width = `${Math.min(100, (currentTime / totalDur) * 100)}%`
      }
    }
  }, [currentTime])

  // Controls
  const toggle = () => {
    const video = videoRef.current
    if (!video || !activeClip) return
    if (isPlaying) {
      video.pause()
      setIsPlaying(false)
    } else {
      video.play().catch(() => {})
      setIsPlaying(true)
    }
  }

  const skipBack = () => {
    const video = videoRef.current
    setIsPlaying(false)
    setCurrentTime(0)
    setDisplayTime(0)
    if (progressRef.current) progressRef.current.style.width = '0%'
    if (video) {
      video.pause()
      if (activeClip) video.currentTime = activeClip.trimStart || 0
    }
  }

  const skipForward = () => {
    const video = videoRef.current
    setIsPlaying(false)
    if (video) {
      video.pause()
      video.currentTime = Math.max(0, (video.duration || 0) - 0.05)
    }
  }

  const onProgressClick = (e) => {
    if (!totalDur) return
    const rect = e.currentTarget.getBoundingClientRect()
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const seekTo = pct * totalDur
    setCurrentTime(seekTo)
    setDisplayTime(seekTo)
    if (progressRef.current) progressRef.current.style.width = `${pct * 100}%`
    const video = videoRef.current
    if (video && activeClip) {
      const vt = seekTo - activeClip.startTime + (activeClip.trimStart || 0)
      video.currentTime = Math.max(0, Math.min(vt, video.duration || 9999))
    }
  }

  // CSS filter
  const filterCSS = [
    `brightness(${filters.brightness}%)`,
    `contrast(${filters.contrast}%)`,
    `saturate(${filters.saturation}%)`,
    filters.blur > 0 ? `blur(${filters.blur}px)` : '',
  ].filter(Boolean).join(' ')

  return (
    <div className="flex flex-col h-full" style={{ background: '#080808' }}>
      {/* Viewport */}
      <div
        className="relative flex-1 flex items-center justify-center overflow-hidden"
        style={{ background: '#000', minHeight: 0 }}
      >
        <div className="preview-scanline" />

        {/* Video element — always mounted */}
        <video
          ref={videoRef}
          playsInline
          className="max-w-full max-h-full object-contain"
          style={{
            filter: filterCSS,
            position: 'relative',
            zIndex: 1,
            display: activeClip ? 'block' : 'none',
          }}
        />

        {/* Empty state */}
        {!activeClip && (
          <div className="flex flex-col items-center justify-center gap-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ background: '#111', border: '1px solid #1a1a1a' }}
            >
              <Play size={20} style={{ color: '#333', marginLeft: 2 }} />
            </div>
            <p className="text-xs font-mono" style={{ color: '#444' }}>Drop a video to begin</p>
          </div>
        )}

        {/* Watermark */}
        {watermark.enabled && watermark.text && (
          <div
            className="absolute font-mono text-white pointer-events-none select-none"
            style={{
              fontSize: 'clamp(10px,1.5vw,15px)',
              opacity: watermark.opacity / 100,
              zIndex: 3,
              textShadow: '0 1px 4px rgba(0,0,0,0.9)',
              ...(watermark.position === 'topLeft'     && { top: 10, left: 10 }),
              ...(watermark.position === 'topRight'    && { top: 10, right: 10 }),
              ...(watermark.position === 'bottomLeft'  && { bottom: 10, left: 10 }),
              ...(watermark.position === 'bottomRight' && { bottom: 10, right: 10 }),
              ...(watermark.position === 'center'      && { top: '50%', left: '50%', transform: 'translate(-50%,-50%)' }),
            }}
          >
            {watermark.text}
          </div>
        )}

        {/* HUD */}
        <div
          className="absolute top-2 left-2 font-mono px-1.5 py-0.5 rounded pointer-events-none"
          style={{ background: '#00000088', color: '#e8ff47', zIndex: 4, fontSize: 'clamp(9px,1.1vw,11px)' }}
        >
          {formatTime(displayTime)}
        </div>
        {filters.activePreset && (
          <div
            className="absolute top-2 right-2 font-mono px-1.5 py-0.5 rounded uppercase pointer-events-none"
            style={{ background: '#e8ff4718', color: '#e8ff47', border: '1px solid #e8ff4733', zIndex: 4, fontSize: 'clamp(9px,1.1vw,11px)' }}
          >
            {filters.activePreset}
          </div>
        )}
      </div>

      {/* Seekbar */}
      <div
        className="h-1.5 cursor-pointer relative group flex-shrink-0"
        style={{ background: '#1a1a1a' }}
        onClick={onProgressClick}
      >
        <div
          ref={progressRef}
          className="h-full pointer-events-none"
          style={{ width: '0%', background: 'linear-gradient(90deg,#e8ff47,#b8cc2e)' }}
        />
        <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: '#ffffff08' }} />
      </div>

      {/* Transport */}
      <div
        className="flex items-center gap-1.5 px-3 py-2 flex-shrink-0"
        style={{ background: '#0d0d0d', borderTop: '1px solid #1a1a1a' }}
      >
        <button onClick={skipBack} className="w-7 h-7 rounded flex items-center justify-center hover:bg-white/5 transition-colors" style={{ color: '#666' }}>
          <SkipBack size={13} />
        </button>

        <button
          onClick={toggle}
          className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 transition-all active:scale-90"
          style={{ background: '#e8ff47', color: '#000', boxShadow: isPlaying ? '0 0 14px #e8ff4760' : 'none' }}
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} style={{ marginLeft: 1 }} />}
        </button>

        <button onClick={skipForward} className="w-7 h-7 rounded flex items-center justify-center hover:bg-white/5 transition-colors" style={{ color: '#666' }}>
          <SkipForward size={13} />
        </button>

        <div className="flex-1" />

        <button
          onClick={() => setLocalMute(!localMute)}
          className="w-7 h-7 rounded flex items-center justify-center hover:bg-white/5 transition-colors"
          style={{ color: localMute ? '#ff4747' : '#666' }}
        >
          {localMute ? <VolumeX size={13} /> : <Volume2 size={13} />}
        </button>

        <span className="font-mono" style={{ color: '#444', fontSize: 'clamp(9px,1.1vw,11px)' }}>
          {formatTime(totalDur)}
        </span>
      </div>
    </div>
  )
}

function formatTime(s) {
  s = s || 0
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  const ms = Math.floor((s % 1) * 10)
  return `${m}:${sec.toString().padStart(2, '0')}.${ms}`
}
