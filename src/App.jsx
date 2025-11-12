import React, { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'

const CANVAS_W = 1080
const CANVAS_H = 1080

const App = () => {
  const canvasRef = useRef(null)
  const [, setCaptured] = useState(false)
  const [templateImage, setTemplateImage] = useState(null)
  const [logoImage, setLogoImage] = useState(null)

  // Form state
  const [headline, setHeadline] = useState('Your Headline Here')
  const [hashtag, setHashtag] = useState('#YourHashtag')
  const [doctorName, setDoctorName] = useState('')
  const [clinicName, setClinicName] = useState('')
  const [dateText, setDateText] = useState('')
  const [qrText, setQrText] = useState('')
  const [showQr, setShowQr] = useState(false)

  // Helper function to load images
  const loadImage = (src) => {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
  }

  // Helper function to wrap text
  const wrapText = (ctx, text, x, y, maxWidth, lineHeight) => {
    const words = text.split(' ')
    let line = ''
    let currentY = y

    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' '
      const metrics = ctx.measureText(testLine)
      const testWidth = metrics.width

      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line, x, currentY)
        line = words[n] + ' '
        currentY += lineHeight
      } else {
        line = testLine
      }
    }
    ctx.fillText(line, x, currentY)
  }

  const drawPoster = async () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')

    // Clear canvas
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H)

    // 2) template image (background)
    if (templateImage) {
      const tw = templateImage.width
      const th = templateImage.height
      let ty = 0
      let tx = (CANVAS_W - tw) / 2

      ctx.globalAlpha = 0.95
      ctx.drawImage(templateImage, tx, ty, tw, th)
      ctx.globalAlpha = 1
    }

    // 3) subtle bottom gradient for legibility
    const grad = ctx.createLinearGradient(0, CANVAS_H * 0.6, 0, CANVAS_H)
    grad.addColorStop(0, 'rgba(0,0,0,0)')
    grad.addColorStop(1, 'rgba(0,0,0,0.75)')
    ctx.fillStyle = grad
    ctx.fillRect(0, CANVAS_H * 0.55, CANVAS_W, CANVAS_H * 0.45)

    // 4) logo (top-right)
    if (logoImage) {
      const LOGO_W = 260
      const LOGO_H = (logoImage.height / logoImage.width) * LOGO_W
      ctx.fillStyle = 'rgba(0,0,0,0.35)'
      ctx.fillRect(CANVAS_W - LOGO_W - 36, 24, LOGO_W + 12, LOGO_H + 12)
      ctx.drawImage(logoImage, CANVAS_W - LOGO_W - 30, 30, LOGO_W, LOGO_H)
    }

    // 5) headline text
    ctx.fillStyle = '#ffffff'
    ctx.font = 'bold 44px system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial'
    wrapText(ctx, headline, 36, CANVAS_H - 250, CANVAS_W - 72, 54)

    // 6) hashtag + meta line
    ctx.fillStyle = '#a7f3d0'
    ctx.font = '700 34px system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial'
    ctx.fillText(hashtag || '', 36, CANVAS_H - 90)

    // doctor / clinic / date
    ctx.fillStyle = '#d1d5db'
    ctx.font = '600 26px system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial'
    const meta = [doctorName && `Dr. ${doctorName}`, clinicName, dateText].filter(Boolean).join(' • ')
    if (meta) ctx.fillText(meta, 36, CANVAS_H - 48)

    // 7) QR (bottom-right)
    if (showQr && qrText) {
      try {
        const dataUrl = await QRCode.toDataURL(qrText, { margin: 1, scale: 6 })
        const qrImg = await loadImage(dataUrl)
        const SIZE = 200
        ctx.fillStyle = 'rgba(0,0,0,0.35)'
        ctx.fillRect(CANVAS_W - SIZE - 36, CANVAS_H - SIZE - 36, SIZE + 12, SIZE + 12)
        ctx.drawImage(qrImg, CANVAS_W - SIZE - 30, CANVAS_H - SIZE - 30, SIZE, SIZE)
      } catch (e) {
        console.error('QR error', e)
      }
    }
  }

  const capture = async () => {
    await drawPoster()
    setCaptured(true)
  }

  const retake = () => {
    setCaptured(false)
  }

  const download = () => {
    const canvas = canvasRef.current
    if (!canvas) return

    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/jpeg', 0.92)
    a.download = 'poster-photo.jpg'
    a.click()
  }

  const share = async () => {
    const canvas = canvasRef.current
    if (!canvas) return

    canvas.toBlob(async (blob) => {
      if (!blob) return download()

      const file = new File([blob], 'poster-photo.jpg', { type: 'image/jpeg' })

      if (navigator.share && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'Poster Photo',
            text: 'Check out this poster!'
          })
        } catch (err) {
          console.error('Share failed:', err)
          download()
        }
      } else {
        download()
      }
    }, 'image/jpeg', 0.92)
  }

  const handleImageUpload = (event, setImage) => {
    const file = event.target.files[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = async (e) => {
        try {
          const img = await loadImage(e.target.result)
          setImage(img)
        } catch (err) {
          console.error('Failed to load image:', err)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  useEffect(() => {
    drawPoster()
  }, [templateImage, logoImage, headline, hashtag, doctorName, clinicName, dateText, qrText, showQr])

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Poster Generator</h1>

      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <div style={{ flex: '1', minWidth: '300px' }}>
          <h2>Controls</h2>

          <div style={{ marginBottom: '15px' }}>
            <label>Template Image:</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleImageUpload(e, setTemplateImage)}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Logo Image:</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleImageUpload(e, setLogoImage)}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Headline:</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              style={{ width: '100%', padding: '8px' }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Hashtag:</label>
            <input
              type="text"
              value={hashtag}
              onChange={(e) => setHashtag(e.target.value)}
              style={{ width: '100%', padding: '8px' }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Doctor Name:</label>
            <input
              type="text"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              style={{ width: '100%', padding: '8px' }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Clinic Name:</label>
            <input
              type="text"
              value={clinicName}
              onChange={(e) => setClinicName(e.target.value)}
              style={{ width: '100%', padding: '8px' }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>Date:</label>
            <input
              type="text"
              value={dateText}
              onChange={(e) => setDateText(e.target.value)}
              style={{ width: '100%', padding: '8px' }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>
              <input
                type="checkbox"
                checked={showQr}
                onChange={(e) => setShowQr(e.target.checked)}
              />
              Show QR Code
            </label>
          </div>

          {showQr && (
            <div style={{ marginBottom: '15px' }}>
              <label>QR Code Text/URL:</label>
              <input
                type="text"
                value={qrText}
                onChange={(e) => setQrText(e.target.value)}
                style={{ width: '100%', padding: '8px' }}
              />
            </div>
          )}

          <div style={{ marginTop: '20px' }}>
            <button onClick={capture} style={{ marginRight: '10px', padding: '10px 20px' }}>
              Capture
            </button>
            <button onClick={retake} style={{ marginRight: '10px', padding: '10px 20px' }}>
              Retake
            </button>
            <button onClick={download} style={{ marginRight: '10px', padding: '10px 20px' }}>
              Download
            </button>
            <button onClick={share} style={{ padding: '10px 20px' }}>
              Share
            </button>
          </div>
        </div>

        <div style={{ flex: '1', minWidth: '300px' }}>
          <h2>Preview</h2>
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            style={{
              maxWidth: '100%',
              height: 'auto',
              border: '1px solid #ccc',
              backgroundColor: '#000'
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default App