import { useEditorStore } from '../store/editorStore'
import { Sliders, Type, Music, Droplets } from 'lucide-react'

const PRESETS = ['none', 'cinematic', 'vintage', 'vivid', 'noir', 'dreamy']

function SliderRow({ label, value, min, max, step = 1, onChange, unit = '' }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between items-center">
        <span className="text-xs font-mono" style={{ color: '#888' }}>{label}</span>
        <span className="text-xs font-mono" style={{ color: '#e8ff47' }}>{value}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
      />
    </div>
  )
}

function Section({ title, icon: Icon, children }) {
  return (
    <div className="border-b" style={{ borderColor: '#1a1a1a' }}>
      <div className="flex items-center gap-2 px-3 py-2" style={{ background: '#0d0d0d' }}>
        <Icon size={12} style={{ color: '#666' }} />
        <span className="text-xs font-mono uppercase tracking-widest" style={{ color: '#555' }}>{title}</span>
      </div>
      <div className="px-3 py-3 space-y-3">
        {children}
      </div>
    </div>
  )
}

export default function Inspector() {
  const {
    filters, updateFilter, applyPreset,
    watermark, updateWatermark,
    musicVolume, setMusicVolume,
    videoVolume, setVideoVolume,
    muteVideo, setMuteVideo,
    outputFormat, setOutputFormat,
    outputQuality, setOutputQuality,
    selectedClipId, getSelectedClip, updateClip,
  } = useEditorStore()

  const selectedClip = getSelectedClip()

  return (
    <div className="h-full overflow-y-auto" style={{ background: '#0a0a0a' }}>

      {/* Selected Clip */}
      {selectedClip && (
        <Section title="Clip" icon={Sliders}>
          <div>
            <p className="text-xs font-mono mb-1" style={{ color: '#888' }}>NAME</p>
            <p className="text-xs truncate" style={{ color: '#ccc' }}>{selectedClip.name}</p>
          </div>
          <SliderRow
            label="TRIM START"
            value={selectedClip.trimStart.toFixed(1)}
            min={0}
            max={selectedClip.trimEnd - 0.1}
            step={0.1}
            unit="s"
            onChange={(v) => updateClip(selectedClip.id, { trimStart: v, duration: selectedClip.trimEnd - v })}
          />
          <SliderRow
            label="TRIM END"
            value={selectedClip.trimEnd.toFixed(1)}
            min={selectedClip.trimStart + 0.1}
            max={selectedClip.trimEnd + 60}
            step={0.1}
            unit="s"
            onChange={(v) => updateClip(selectedClip.id, { trimEnd: v, duration: v - selectedClip.trimStart })}
          />
        </Section>
      )}

      {/* Filters */}
      <Section title="Color & Filters" icon={Droplets}>
        {/* Presets */}
        <div>
          <p className="text-xs font-mono mb-2" style={{ color: '#666' }}>PRESETS</p>
          <div className="flex flex-wrap gap-1">
            {PRESETS.map(p => (
              <button
                key={p}
                className="filter-btn"
                style={filters.activePreset === p || (p === 'none' && !filters.activePreset) ? {
                  borderColor: '#e8ff47',
                  color: '#e8ff47',
                  background: '#e8ff4720',
                } : {}}
                onClick={() => applyPreset(p)}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <SliderRow
          label="BRIGHTNESS"
          value={filters.brightness}
          min={0}
          max={200}
          onChange={(v) => updateFilter('brightness', v)}
          unit="%"
        />
        <SliderRow
          label="CONTRAST"
          value={filters.contrast}
          min={0}
          max={200}
          onChange={(v) => updateFilter('contrast', v)}
          unit="%"
        />
        <SliderRow
          label="SATURATION"
          value={filters.saturation}
          min={0}
          max={300}
          onChange={(v) => updateFilter('saturation', v)}
          unit="%"
        />
        <SliderRow
          label="BLUR"
          value={filters.blur}
          min={0}
          max={10}
          step={0.1}
          onChange={(v) => updateFilter('blur', v)}
          unit="px"
        />
      </Section>

      {/* Watermark */}
      <Section title="Watermark" icon={Type}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono" style={{ color: '#888' }}>ENABLE</span>
          <button
            onClick={() => updateWatermark({ enabled: !watermark.enabled })}
            className="w-10 h-5 rounded-full relative transition-colors"
            style={{ background: watermark.enabled ? '#e8ff47' : '#2a2a2a' }}
          >
            <div
              className="absolute w-4 h-4 rounded-full top-0.5 transition-all"
              style={{
                left: watermark.enabled ? '22px' : '2px',
                background: watermark.enabled ? '#000' : '#555',
              }}
            />
          </button>
        </div>

        {watermark.enabled && (
          <>
            <div>
              <p className="text-xs font-mono mb-1" style={{ color: '#888' }}>TEXT</p>
              <input
                type="text"
                value={watermark.text}
                onChange={(e) => updateWatermark({ text: e.target.value })}
                className="w-full rounded px-2 py-1.5 text-xs font-mono outline-none"
                style={{
                  background: '#161616',
                  border: '1px solid #252525',
                  color: '#e8ff47',
                }}
                placeholder="Watermark text..."
              />
            </div>

            <div>
              <p className="text-xs font-mono mb-1" style={{ color: '#888' }}>POSITION</p>
              <div className="grid grid-cols-3 gap-1">
                {['topLeft', 'topRight', 'bottomLeft', 'bottomRight', 'center'].map(pos => (
                  <button
                    key={pos}
                    className="filter-btn text-center"
                    style={watermark.position === pos ? {
                      borderColor: '#e8ff47',
                      color: '#e8ff47',
                      background: '#e8ff4720',
                    } : {}}
                    onClick={() => updateWatermark({ position: pos })}
                  >
                    {pos.replace(/([A-Z])/g, ' $1').trim().split(' ').map(w => w[0]).join('')}
                  </button>
                ))}
              </div>
            </div>

            <SliderRow
              label="OPACITY"
              value={watermark.opacity}
              min={10}
              max={100}
              onChange={(v) => updateWatermark({ opacity: v })}
              unit="%"
            />
          </>
        )}
      </Section>

      {/* Audio */}
      <Section title="Audio Mix" icon={Music}>
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs font-mono" style={{ color: '#888' }}>MUTE VIDEO</span>
          <button
            onClick={() => setMuteVideo(!muteVideo)}
            className="w-10 h-5 rounded-full relative transition-colors"
            style={{ background: muteVideo ? '#ff4747' : '#2a2a2a' }}
          >
            <div
              className="absolute w-4 h-4 rounded-full top-0.5 transition-all"
              style={{
                left: muteVideo ? '22px' : '2px',
                background: muteVideo ? '#000' : '#555',
              }}
            />
          </button>
        </div>

        <SliderRow
          label="VIDEO VOLUME"
          value={videoVolume}
          min={0}
          max={200}
          onChange={setVideoVolume}
          unit="%"
        />
        <SliderRow
          label="MUSIC VOLUME"
          value={musicVolume}
          min={0}
          max={200}
          onChange={setMusicVolume}
          unit="%"
        />
      </Section>

      {/* Output */}
      <Section title="Export Settings" icon={Sliders}>
        <div>
          <p className="text-xs font-mono mb-2" style={{ color: '#666' }}>FORMAT</p>
          <div className="flex gap-1">
            {['mp4', 'gif'].map(f => (
              <button
                key={f}
                className="filter-btn flex-1"
                style={outputFormat === f ? {
                  borderColor: '#e8ff47',
                  color: '#e8ff47',
                  background: '#e8ff4720',
                } : {}}
                onClick={() => setOutputFormat(f)}
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-mono mb-2" style={{ color: '#666' }}>QUALITY</p>
          <div className="flex gap-1">
            {['low', 'medium', 'high'].map(q => (
              <button
                key={q}
                className="filter-btn flex-1"
                style={outputQuality === q ? {
                  borderColor: '#e8ff47',
                  color: '#e8ff47',
                  background: '#e8ff4720',
                } : {}}
                onClick={() => setOutputQuality(q)}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </Section>
    </div>
  )
}
