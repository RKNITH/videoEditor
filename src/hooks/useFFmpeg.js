import { useRef, useState, useCallback } from 'react'
import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'
import toast from 'react-hot-toast'
import { useEditorStore } from '../store/editorStore'

export function useFFmpeg() {
  const ffmpegRef = useRef(null)
  const [loaded, setLoaded] = useState(false)
  const [loading, setLoading] = useState(false)
  const { setRenderProgress, setIsRendering } = useEditorStore()

  const load = useCallback(async () => {
    if (loaded || loading) return
    setLoading(true)
    const toastId = toast.loading('Loading FFmpeg engine...')
    try {
      const ffmpeg = new FFmpeg()
      ffmpegRef.current = ffmpeg

      ffmpeg.on('log', ({ message }) => {
        // console.log('[FFmpeg]', message)
      })

      ffmpeg.on('progress', ({ progress }) => {
        const pct = Math.round(progress * 100)
        setRenderProgress(pct)
      })

      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm'
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      })

      setLoaded(true)
      toast.success('FFmpeg loaded!', { id: toastId })
    } catch (err) {
      console.error('FFmpeg load error:', err)
      toast.error('Failed to load FFmpeg. Check CORS headers.', { id: toastId })
    } finally {
      setLoading(false)
    }
  }, [loaded, loading, setRenderProgress])

  const render = useCallback(async ({
    tracks,
    filters,
    watermark,
    musicVolume,
    videoVolume,
    muteVideo,
    outputFormat,
    outputQuality,
  }) => {
    if (!ffmpegRef.current || !loaded) {
      toast.error('FFmpeg not loaded yet!')
      return null
    }

    const ffmpeg = ffmpegRef.current
    setIsRendering(true)
    setRenderProgress(0)

    const toastId = toast.loading('Preparing files...', {
      style: { background: '#161616', color: '#f0f0f0', border: '1px solid #252525' },
    })

    try {
      // Collect all clips
      const allClips = tracks.flatMap(t => t.clips)

      if (allClips.length === 0) {
        toast.error('No clips on timeline!', { id: toastId })
        setIsRendering(false)
        return null
      }

      // Write files to FFmpeg virtual FS
      const writtenFiles = new Set()
      for (const clip of allClips) {
        const fname = `input_${clip.mediaId}.${getExtFromUrl(clip.url)}`
        if (!writtenFiles.has(fname)) {
          try {
            const data = await fetchFile(clip.url)
            await ffmpeg.writeFile(fname, data)
            writtenFiles.add(fname)
          } catch (e) {
            console.warn(`Could not load ${clip.name}:`, e)
          }
        }
      }

      toast.loading('Processing video...', { id: toastId })

      // Build a simple concat/overlay pipeline
      const videoClips = tracks
        .filter(t => t.type === 'video')
        .flatMap(t => t.clips)

      const audioClips = tracks
        .filter(t => t.type === 'audio')
        .flatMap(t => t.clips)

      const musicClips = tracks
        .filter(t => t.type === 'music')
        .flatMap(t => t.clips)

      const imageClips = tracks
        .filter(t => t.type === 'image')
        .flatMap(t => t.clips)

      // Build filter_complex string
      const qualityMap = { low: '28', medium: '23', high: '18' }
      const crf = qualityMap[outputQuality] || '23'

      // Simple approach: process first video clip with filters
      if (videoClips.length === 0) {
        // Create a test card if no video
        const cmd = buildTestCardCmd(outputFormat)
        await ffmpeg.exec(cmd)
      } else {
        const cmd = buildRenderCmd({
          videoClips,
          audioClips,
          musicClips,
          imageClips,
          filters,
          watermark,
          musicVolume,
          videoVolume,
          muteVideo,
          outputFormat,
          crf,
        })
        await ffmpeg.exec(cmd)
      }

      const outputFile = `output.${outputFormat}`
      const data = await ffmpeg.readFile(outputFile)
      const mimeType = outputFormat === 'gif' ? 'image/gif' : 'video/mp4'
      const blob = new Blob([data.buffer], { type: mimeType })
      const url = URL.createObjectURL(blob)

      // Cleanup
      for (const fname of writtenFiles) {
        try { await ffmpeg.deleteFile(fname) } catch {}
      }
      try { await ffmpeg.deleteFile(outputFile) } catch {}

      setRenderProgress(100)
      toast.success(`Render complete! Downloading ${outputFormat.toUpperCase()}...`, { id: toastId })
      setIsRendering(false)
      return { url, blob, format: outputFormat }
    } catch (err) {
      console.error('Render error:', err)
      toast.error(`Render failed: ${err.message}`, { id: toastId })
      setIsRendering(false)
      return null
    }
  }, [loaded, setRenderProgress, setIsRendering])

  return { load, loaded, loading, render }
}

function getExtFromUrl(url) {
  try {
    const u = new URL(url)
    const path = u.pathname
    const ext = path.split('.').pop().toLowerCase()
    if (['mp4', 'webm', 'mov', 'avi', 'mkv'].includes(ext)) return ext
    if (['mp3', 'wav', 'ogg', 'aac'].includes(ext)) return ext
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return ext
  } catch {}
  return 'mp4'
}

function buildTestCardCmd(format) {
  if (format === 'gif') {
    return [
      '-f', 'lavfi', '-i', 'color=c=black:size=640x360:duration=3',
      '-vf', 'fps=12',
      '-y', `output.gif`
    ]
  }
  return [
    '-f', 'lavfi', '-i', 'testsrc=size=640x360:rate=25:duration=5',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-y', 'output.mp4'
  ]
}

function buildRenderCmd({
  videoClips, audioClips, musicClips, imageClips,
  filters, watermark, musicVolume, videoVolume, muteVideo,
  outputFormat, crf
}) {
  const cmd = []
  const inputMap = []
  let inputIdx = 0

  // Add video inputs
  for (const clip of videoClips) {
    const fname = `input_${clip.mediaId}.${getExtFromUrl(clip.url)}`
    cmd.push('-i', fname)
    inputMap.push({ idx: inputIdx++, clip, type: 'video' })
  }

  // Add audio inputs
  for (const clip of audioClips) {
    const fname = `input_${clip.mediaId}.${getExtFromUrl(clip.url)}`
    cmd.push('-i', fname)
    inputMap.push({ idx: inputIdx++, clip, type: 'audio' })
  }

  // Add music inputs
  for (const clip of musicClips) {
    const fname = `input_${clip.mediaId}.${getExtFromUrl(clip.url)}`
    cmd.push('-i', fname)
    inputMap.push({ idx: inputIdx++, clip, type: 'music' })
  }

  // Build filter_complex
  const filterParts = []
  const videoInputs = inputMap.filter(m => m.type === 'video')
  const audioInputs = inputMap.filter(m => m.type === 'audio')
  const musicInputs = inputMap.filter(m => m.type === 'music')

  let currentVideo = ''
  let currentAudio = ''

  if (videoInputs.length === 0) {
    cmd.push('-f', 'lavfi', '-i', 'color=c=black:size=640x360:duration=10')
    currentVideo = `[${inputIdx}:v]`
    inputIdx++
  } else if (videoInputs.length === 1) {
    const vi = videoInputs[0]
    // Trim + scale
    filterParts.push(`[${vi.idx}:v]trim=start=${vi.clip.trimStart}:end=${vi.clip.trimEnd},setpts=PTS-STARTPTS,scale=640:360:force_original_aspect_ratio=decrease,pad=640:360:(ow-iw)/2:(oh-ih)/2[v0]`)
    currentVideo = '[v0]'
  } else {
    // Concat multiple videos
    for (let i = 0; i < videoInputs.length; i++) {
      const vi = videoInputs[i]
      filterParts.push(`[${vi.idx}:v]trim=start=${vi.clip.trimStart}:end=${vi.clip.trimEnd},setpts=PTS-STARTPTS,scale=640:360:force_original_aspect_ratio=decrease,pad=640:360:(ow-iw)/2:(oh-ih)/2[v${i}]`)
    }
    const concatInputs = videoInputs.map((_, i) => `[v${i}]`).join('')
    filterParts.push(`${concatInputs}concat=n=${videoInputs.length}:v=1:a=0[vconcated]`)
    currentVideo = '[vconcated]'
  }

  // Apply color filters
  const { brightness, contrast, saturation, blur } = filters
  const eq = `eq=brightness=${(brightness - 100) / 100}:contrast=${contrast / 100}:saturation=${saturation / 100}`
  const blurFilter = blur > 0 ? `,gblur=sigma=${blur}` : ''
  filterParts.push(`${currentVideo}${eq}${blurFilter}[vfiltered]`)
  currentVideo = '[vfiltered]'

  // Watermark text overlay
  if (watermark.enabled && watermark.text) {
    const posMap = {
      topLeft: 'x=20:y=20',
      topRight: 'x=w-tw-20:y=20',
      bottomLeft: 'x=20:y=h-th-20',
      bottomRight: 'x=w-tw-20:y=h-th-20',
      center: 'x=(w-tw)/2:y=(h-th)/2',
    }
    const pos = posMap[watermark.position] || posMap.bottomRight
    const alpha = (watermark.opacity / 100).toFixed(2)
    filterParts.push(`${currentVideo}drawtext=text='${watermark.text}':fontcolor=white@${alpha}:fontsize=24:${pos}[vwm]`)
    currentVideo = '[vwm]'
  }

  // Audio handling
  const muteScale = muteVideo ? 0 : videoVolume / 100
  const musicScale = musicVolume / 100

  if (videoInputs.length > 0) {
    if (videoInputs.length === 1) {
      filterParts.push(`[${videoInputs[0].idx}:a]volume=${muteScale}[va0]`)
      currentAudio = '[va0]'
    } else {
      for (let i = 0; i < videoInputs.length; i++) {
        filterParts.push(`[${videoInputs[i].idx}:a]volume=${muteScale}[va${i}]`)
      }
      const concatAudio = videoInputs.map((_, i) => `[va${i}]`).join('')
      filterParts.push(`${concatAudio}concat=n=${videoInputs.length}:v=0:a=1[vaconcated]`)
      currentAudio = '[vaconcated]'
    }
  }

  // Mix background music
  if (musicInputs.length > 0) {
    const mi = musicInputs[0]
    filterParts.push(`[${mi.idx}:a]volume=${musicScale}[music0]`)
    if (currentAudio) {
      filterParts.push(`${currentAudio}[music0]amix=inputs=2:duration=first[afinal]`)
      currentAudio = '[afinal]'
    } else {
      currentAudio = '[music0]'
    }
  }

  // Finalize video label
  filterParts.push(`${currentVideo}copy[vout]`)

  if (filterParts.length > 0) {
    cmd.push('-filter_complex', filterParts.join(';'))
    cmd.push('-map', '[vout]')
    if (currentAudio) cmd.push('-map', currentAudio)
  }

  if (outputFormat === 'gif') {
    cmd.push('-vf', 'fps=12,scale=480:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse')
    cmd.push('-loop', '0')
    cmd.push('-y', 'output.gif')
  } else {
    cmd.push('-c:v', 'libx264')
    cmd.push('-crf', crf)
    cmd.push('-preset', 'ultrafast')
    cmd.push('-pix_fmt', 'yuv420p')
    if (currentAudio) {
      cmd.push('-c:a', 'aac', '-b:a', '128k')
    }
    cmd.push('-movflags', '+faststart')
    cmd.push('-y', 'output.mp4')
  }

  return cmd
}
