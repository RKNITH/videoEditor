import { create } from 'zustand'

let clipIdCounter = 0
const nextId = () => `clip_${++clipIdCounter}`

export const useEditorStore = create((set, get) => ({
  // Media library
  mediaFiles: [],

  // Timeline tracks
  tracks: [
    { id: 'video-1', type: 'video', label: 'Video Track 1', clips: [] },
    { id: 'video-2', type: 'video', label: 'Video Track 2', clips: [] },
    { id: 'audio-1', type: 'audio', label: 'Audio Track', clips: [] },
    { id: 'music-1', type: 'music', label: 'Music Track', clips: [] },
    { id: 'image-1', type: 'image', label: 'Image / Overlay', clips: [] },
  ],

  // Playback
  currentTime: 0,
  isPlaying: false,
  duration: 30,
  zoomLevel: 1,

  // Selected
  selectedClipId: null,

  // Filters & settings
  filters: {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    blur: 0,
    activePreset: null,
  },

  // Watermark
  watermark: {
    enabled: false,
    text: 'VideoStudio',
    position: 'bottomRight',
    opacity: 80,
  },

  // Audio/music
  musicVolume: 50,
  videoVolume: 100,
  muteVideo: false,

  // Output
  outputFormat: 'mp4',
  outputQuality: 'high',
  renderProgress: 0,
  isRendering: false,

  // Actions
  addMediaFile: (file) => set((state) => ({
    mediaFiles: [...state.mediaFiles, file],
  })),

  removeMediaFile: (id) => set((state) => ({
    mediaFiles: state.mediaFiles.filter(f => f.id !== id),
    tracks: state.tracks.map(track => ({
      ...track,
      clips: track.clips.filter(c => c.mediaId !== id),
    })),
  })),

  addClipToTrack: (trackId, mediaFile, startTime = null) => set((state) => {
    const track = state.tracks.find(t => t.id === trackId)
    if (!track) return state

    // Calculate start time if not given
    const autoStart = startTime !== null ? startTime :
      track.clips.length > 0
        ? Math.max(...track.clips.map(c => c.startTime + c.duration))
        : 0

    const clip = {
      id: nextId(),
      mediaId: mediaFile.id,
      name: mediaFile.name,
      type: mediaFile.type,
      startTime: autoStart,
      duration: mediaFile.duration || 5,
      trimStart: 0,
      trimEnd: mediaFile.duration || 5,
      url: mediaFile.url,
    }

    return {
      tracks: state.tracks.map(t =>
        t.id === trackId ? { ...t, clips: [...t.clips, clip] } : t
      ),
      duration: Math.max(state.duration, autoStart + clip.duration),
    }
  }),

  removeClip: (clipId) => set((state) => ({
    tracks: state.tracks.map(track => ({
      ...track,
      clips: track.clips.filter(c => c.id !== clipId),
    })),
    selectedClipId: state.selectedClipId === clipId ? null : state.selectedClipId,
  })),

  updateClip: (clipId, updates) => set((state) => ({
    tracks: state.tracks.map(track => ({
      ...track,
      clips: track.clips.map(c => c.id === clipId ? { ...c, ...updates } : c),
    })),
  })),

  selectClip: (clipId) => set({ selectedClipId: clipId }),

  setCurrentTime: (time) => set({ currentTime: time }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setDuration: (duration) => set({ duration }),
  setZoomLevel: (zoom) => set({ zoomLevel: zoom }),

  updateFilter: (key, value) => set((state) => ({
    filters: { ...state.filters, [key]: value, activePreset: key === 'activePreset' ? value : state.filters.activePreset },
  })),

  applyPreset: (preset) => {
    const presets = {
      cinematic: { brightness: 95, contrast: 115, saturation: 85, blur: 0 },
      vintage: { brightness: 105, contrast: 90, saturation: 70, blur: 0 },
      vivid: { brightness: 105, contrast: 120, saturation: 140, blur: 0 },
      noir: { brightness: 90, contrast: 130, saturation: 0, blur: 0 },
      dreamy: { brightness: 110, contrast: 95, saturation: 110, blur: 1 },
      none: { brightness: 100, contrast: 100, saturation: 100, blur: 0 },
    }
    const p = presets[preset] || presets.none
    set((state) => ({
      filters: { ...state.filters, ...p, activePreset: preset === 'none' ? null : preset },
    }))
  },

  updateWatermark: (updates) => set((state) => ({
    watermark: { ...state.watermark, ...updates },
  })),

  setMusicVolume: (v) => set({ musicVolume: v }),
  setVideoVolume: (v) => set({ videoVolume: v }),
  setMuteVideo: (m) => set({ muteVideo: m }),
  setOutputFormat: (f) => set({ outputFormat: f }),
  setOutputQuality: (q) => set({ outputQuality: q }),
  setRenderProgress: (p) => set({ renderProgress: p }),
  setIsRendering: (r) => set({ isRendering: r }),

  getSelectedClip: () => {
    const { tracks, selectedClipId } = get()
    for (const track of tracks) {
      const clip = track.clips.find(c => c.id === selectedClipId)
      if (clip) return clip
    }
    return null
  },

  getAllClips: () => {
    const { tracks } = get()
    return tracks.flatMap(t => t.clips)
  },

  getTotalDuration: () => {
    const { tracks } = get()
    let max = 0
    for (const track of tracks) {
      for (const clip of track.clips) {
        max = Math.max(max, clip.startTime + clip.duration)
      }
    }
    return max || 30
  },
}))
