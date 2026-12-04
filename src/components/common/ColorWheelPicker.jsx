import { useState, useRef, useEffect } from 'react'
import { cn } from '../../utils'

const ColorWheelPicker = ({
  initialHEX = '#1C1C1C',
  onColorSelect,
  allowedColors = [],
  showAlpha = false,
}) => {
  const canvasRef = useRef(null)
  const [hex, setHex] = useState(initialHEX)
  const [hue, setHue] = useState(0)
  const [saturation, setSaturation] = useState(1)
  const [lightness, setLightness] = useState(1)
  const [selectedX, setSelectedX] = useState(0)
  const [selectedY, setSelectedY] = useState(0)

  // Convert HEX to RGB
  const hexToRgb = (hex) => {
    const clean = hex.replace('#', '')
    if (clean.length === 3) {
      return { r: parseInt(clean[0] + clean[0], 16), g: parseInt(clean[1] + clean[1], 16), b: parseInt(clean[2] + clean[2], 16) }
    }
    if (clean.length === 6) {
      return { r: parseInt(clean.slice(0, 2), 16), g: parseInt(clean.slice(2, 4), 16), b: parseInt(clean.slice(4, 6), 16) }
    }
    return { r: 0, g: 0, b: 0 }
  }

  // Convert HEX to HSL
  const hexToHsl = (hex) => {
    const { r: red, g: green, b: blue } = hexToRgb(hex)
    const r = red / 255
    const g = green / 255
    const b = blue / 255
    const max = Math.max(r, g, b), min = Math.min(r, g, b)
    let h, s, l = (max + min) / 2
    if (max === min) { h = s = 0 } else {
      const d = max - min
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break
        case g: h = (b - r) / d + 2; break
        case b: h = (r - g) / d + 4; break
      }
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100) / 100, l: Math.round(l * 100) / 100 }
  }

  // Convert HSL to HEX
  const hslToHex = (h, s, l) => {
    h /= 360; s /= 100; l /= 100
    let r, g, b
    if (s === 0) { r = g = b = l } else {
      const hue2rgb = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p }
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s
      const p = 2 * l - q
      r = Math.round(hue2rgb(p, q, h + 1 / 3) * 255)
      g = Math.round(hue2rgb(p, q, h) * 255)
      b = Math.round(hue2rgb(p, q, h - 1 / 3) * 255)
    }
    const toHex = n => n.toString(16).padStart(2, '0')
    return '#' + toHex(r) + toHex(g) + toHex(b)
  }

  // Update from canvas coordinates
  const updateFromCoordinates = (clientX, clientY) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const normX = (clientX - rect.left) / rect.width
    const normY = (clientY - rect.top) / rect.height
    const clampedX = Math.max(0, Math.min(1, normX))
    const clampedY = Math.max(0, Math.min(1, normY))

    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const radius = Math.min(rect.width, rect.height) / 2 * 0.7

    const dx = clampedX * rect.width - centerX
    const dy = -(clampedY * rect.height - centerY)

    let newHue = Math.atan2(dy, dx) * (180 / Math.PI)
    if (newHue < 0) newHue += 360
    setHue(newHue)

    const sx = (clampedX - 0.5) * 2
    const sy = (clampedY - 0.5) * 2
    const distFromCenter = Math.sqrt(sx * sx + sy * sy)
    const nextSaturation = Math.min(1, distFromCenter * 1.5)
    const nextLightness = (1 - sy) / 2
    setSaturation(nextSaturation)
    setLightness(nextLightness)

    setSelectedX(clampedX)
    setSelectedY(clampedY)

    const newHex = hslToHex(newHue, nextSaturation * 100, nextLightness * 100)
    setHex(newHex)
    onColorSelect?.({ hex: newHex, rgb: [hexToRgb(newHex).r, hexToRgb(newHex).g, hexToRgb(newHex).b], hsl: { h: newHue, s: nextSaturation * 100, l: nextLightness * 100 } })
  }

  const resetColor = () => {
    setHex('#1C1C1C')
    setHue(0)
    setSaturation(1)
    setLightness(1)
    setSelectedX(0)
    setSelectedY(0)
    onColorSelect?.({ hex: '#1C1C1C', rgb: [28, 28, 28], hsl: { h: 0, s: 100, l: 100 } })
  }

  // Generate gradient background
  const generateGradient = () => {
    const canvas = canvasRef.current
    if (!canvas) return ''
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    const width = canvas.width, height = canvas.height
    const centerX = width / 2, centerY = height / 2
    const radius = Math.min(width, height) / 2 * 0.7
    const imgData = ctx.createImageData(width, height)
    const data = imgData.data

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const dx = x - centerX, dy = -(y - centerY)
        let angle = Math.atan2(dy, dx) * (180 / Math.PI)
        if (angle < 0) angle += 360
        const distFromCenter = Math.sqrt(dx * dx + dy * dy) / radius
        const sat = Math.min(1, distFromCenter * 1.3)
        const light = (-dy / radius * 0.5 + 0.5)
        const clampedSat = Math.max(0, Math.min(1, sat))
        const clampedLight = Math.max(0, Math.min(1, light))
        const h = angle
        const c = (1 - Math.abs(2 * clampedLight - 1)) * clampedSat
        const hp = h / 60
        const xVal = c * (1 - Math.abs((hp % 2) - 1))
        const m = clampedLight - c / 2
        let r, g, b
        if (hp <= 1) { r = c; g = xVal; b = 0 }
        else if (hp <= 2) { r = xVal; g = c; b = 0 }
        else if (hp <= 3) { r = 0; g = c; b = xVal }
        else if (hp <= 4) { r = 0; g = xVal; b = c }
        else if (hp <= 5) { r = xVal; g = 0; b = c }
        else { r = c; g = 0; b = xVal }
        const rgb = [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)]
        const idx = (y * width + x) * 4
        data[idx] = rgb[0]; data[idx + 1] = rgb[1]; data[idx + 2] = rgb[2]; data[idx + 3] = 255
      }
    }
    ctx.putImageData(imgData, 0, 0)
    return canvas.toDataURL()
  }

  // Get contrast text color
  const getContrastText = (hex) => {
    const clean = hex.replace('#', '')
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    const brightness = (r * 299 + g * 588 + b * 114) / 1000
    return brightness > 180 ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.8)'
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="cursor-crosshair rounded-2xl bg-sand p-1"
          width={320}
          height={300}
          style={{ backgroundImage: `url(${generateGradient()})` }}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture?.(event.pointerId)
            updateFromCoordinates(event.clientX, event.clientY)
          }}
          onPointerMove={(event) => {
            if (event.buttons === 1) updateFromCoordinates(event.clientX, event.clientY)
          }}
        />
        {hex && (
          <div className="pointer-events-none absolute -inset-1 rounded-full opacity-20 transform translate-middle"
            style={{ width: '200%', height: '200%', transform: `translate(${selectedX * 100 - 50}%, ${-selectedY * 100 - 50}%)` }}
          />
        )}
        {hex && (
          <div className="absolute pointer-events-none inset-0">
            <div className="absolute start-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-px w-full border-dashed border-white/20" />
            <div className="absolute start-1/2 top-1/2 -translate-x-1/2 -h-px w-full bg-white/30" />
            <div className="absolute start-1/2 top-1/2 -translate-y-1/2 w-full -h-px bg-white/30" />
          </div>
        )}
        <div className="absolute start-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-1 w-1 rounded-full bg-white/40" />
      </div>

      <div className="mt-4 pt-4 border-t border-line">
        <label className="block text-[9px] font-medium uppercase tracking-[0.1em] text-muted mb-2">Colors</label>
        <div className="flex gap-1.5 flex-wrap">
          {/* Allow multiple colors from allowedColors prop - use inline style for background */}
          {allowedColors.length > 0 && allowedColors.map((c, i) => {
            const rgb = hexToRgb(c)
            const contrast = getContrastText(c)
            // Use a simple span with inline background color
            return (
              <span key={i}
                style={{ borderRadius: '4px', backgroundColor: c, color: contrast, padding: '2px 6px', margin: '0 2px' }}
                title={c}
              >
                {c}
              </span>
            )
          })}

          {/* Add current color as swatch - use inline style */}
          {hex && (
            <span
              style={{ borderRadius: '4px', backgroundColor: hex, color: getContrastText(hex), padding: '2px 6px', margin: '0 2px' }}
              title={hex}
            >
              {hex}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-line">
        <button type="button" onClick={() => resetColor()} className="flex items-center gap-2 rounded-border px-4 py-2 text-[9px] font-medium uppercase text-muted bg-canvas hover:bg-canvas/50 transition">
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M6 2a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6z" />
            <path d="M14 2v2h2v2h-2v2h2v4h-2v2h-2v2h2v-4h-2v-2h2v-2h-2v4h-2v-4h2v-2h-2V6zM6 10v2h4v2H6v-2h-2v-2H6zM14 10v2h2v2h-2v2h-2v4h2v2h-2v2h-2v-4h-2v-2h-2v-2h2v-2h-2V6z" />
          </svg>
          Reset
        </button>
      </div>
    </div>
  )
}

export default ColorWheelPicker