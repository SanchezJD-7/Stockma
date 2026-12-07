import { useEffect, useRef, useState } from 'react'
import { PrimaryButton, SecondaryButton } from '../../../../styles/components/buttons.styles'
import { ProfileModalShell } from '../ProfileModalShell/ProfileModalShell'
import './AvatarCropModal.css'

type Props = {
  open: boolean
  imageSrc: string | null
  onCancel: () => void
  onSave: (dataUrl: string) => void
}

type CropState = {
  img: HTMLImageElement | null
  naturalW: number
  naturalH: number
  scale: number
  minScale: number
  x: number
  y: number
  dragging: boolean
  startX: number
  startY: number
  baseX: number
  baseY: number
}

function initialCrop(): CropState {
  return {
    img: null,
    naturalW: 0,
    naturalH: 0,
    scale: 1,
    minScale: 1,
    x: 0,
    y: 0,
    dragging: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
  }
}

export function AvatarCropModal({ open, imageSrc, onCancel, onSave }: Props) {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const cropRef = useRef<CropState>(initialCrop())
  const [zoom, setZoom] = useState(1)
  const [dragging, setDragging] = useState(false)
  const [renderTick, setRenderTick] = useState(0)

  function applyTransform() {
    const stage = stageRef.current
    const imgEl = imageRef.current
    const crop = cropRef.current
    if (!stage || !imgEl || !crop.img) return
    const stageSize = stage.clientWidth || 320
    const cropSize = stageSize - 48
    const drawW = crop.naturalW * crop.scale
    const drawH = crop.naturalH * crop.scale
    const minX = 24 + cropSize - drawW
    const maxX = 24
    const minY = 24 + cropSize - drawH
    const maxY = 24
    crop.x = Math.min(maxX, Math.max(minX, crop.x))
    crop.y = Math.min(maxY, Math.max(minY, crop.y))
    imgEl.style.width = `${drawW}px`
    imgEl.style.height = `${drawH}px`
    imgEl.style.transform = `translate(${crop.x}px, ${crop.y}px)`
  }

  useEffect(() => {
    if (!open || !imageSrc) return
    const crop = cropRef.current
    const image = new Image()
    image.onload = () => {
      crop.img = image
      crop.naturalW = image.naturalWidth
      crop.naturalH = image.naturalHeight
      if (imageRef.current) imageRef.current.src = image.src
      requestAnimationFrame(() => {
        const stage = stageRef.current
        if (!stage) return
        const stageSize = stage.clientWidth || 320
        const cropSize = stageSize - 48
        crop.minScale = Math.max(cropSize / crop.naturalW, cropSize / crop.naturalH)
        crop.scale = crop.minScale
        setZoom(1)
        const drawW = crop.naturalW * crop.scale
        const drawH = crop.naturalH * crop.scale
        crop.x = (stageSize - drawW) / 2
        crop.y = (stageSize - drawH) / 2
        applyTransform()
        setRenderTick((v) => v + 1)
      })
    }
    image.src = imageSrc
    return () => {
      cropRef.current = initialCrop()
      setDragging(false)
      setZoom(1)
    }
  }, [open, imageSrc])

  function handlePointerDown(clientX: number, clientY: number) {
    const crop = cropRef.current
    if (!crop.img) return
    crop.dragging = true
    crop.startX = clientX
    crop.startY = clientY
    crop.baseX = crop.x
    crop.baseY = crop.y
    setDragging(true)
  }

  function handlePointerMove(clientX: number, clientY: number) {
    const crop = cropRef.current
    if (!crop.dragging) return
    crop.x = crop.baseX + (clientX - crop.startX)
    crop.y = crop.baseY + (clientY - crop.startY)
    applyTransform()
  }

  function handlePointerUp() {
    cropRef.current.dragging = false
    setDragging(false)
  }

  function handleZoom(nextZoom: number) {
    const crop = cropRef.current
    const stage = stageRef.current
    if (!crop.img || !stage) return
    const stageSize = stage.clientWidth || 320
    const center = stageSize / 2
    const prevScale = crop.scale
    const nextScale = crop.minScale * nextZoom
    const imgCenterX = (center - crop.x) / prevScale
    const imgCenterY = (center - crop.y) / prevScale
    crop.scale = nextScale
    crop.x = center - imgCenterX * nextScale
    crop.y = center - imgCenterY * nextScale
    setZoom(nextZoom)
    applyTransform()
  }

  function handleSave() {
    const crop = cropRef.current
    const stage = stageRef.current
    if (!crop.img || !stage) return
    const stageSize = stage.clientWidth || 320
    const cropSize = stageSize - 48
    const srcX = (24 - crop.x) / crop.scale
    const srcY = (24 - crop.y) / crop.scale
    const srcSize = cropSize / crop.scale
    const out = document.createElement('canvas')
    out.width = 256
    out.height = 256
    const ctx = out.getContext('2d')
    if (!ctx) return
    ctx.drawImage(crop.img, srcX, srcY, srcSize, srcSize, 0, 0, 256, 256)
    onSave(out.toDataURL('image/jpeg', 0.9))
  }

  return (
    <ProfileModalShell
      id='avatar-crop-modal'
      title='Editar foto de perfil'
      subtitle='Ajusta la imagen para definir la foto circular.'
      open={open}
      onCancel={onCancel}
      footer={
        <>
          <SecondaryButton type='button' id='avatar-crop-cancel' onClick={onCancel}>
            Cancelar
          </SecondaryButton>
          <PrimaryButton type='button' id='avatar-crop-save' onClick={handleSave}>
            Guardar foto
          </PrimaryButton>
        </>
      }
    >
      <div className='profile-modal__crop-body'>
        <div
          ref={stageRef}
          className={`profile-modal__crop-stage${dragging ? ' is-dragging' : ''}`}
          id='avatar-crop-stage'
          data-render-tick={renderTick}
          onPointerDown={(e) => {
            if (!cropRef.current.img) return
            e.currentTarget.setPointerCapture?.(e.pointerId)
            handlePointerDown(e.clientX, e.clientY)
          }}
          onPointerMove={(e) => handlePointerMove(e.clientX, e.clientY)}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          <img
            ref={imageRef}
            className='profile-modal__crop-image'
            id='avatar-crop-image'
            alt='Vista previa de recorte'
            draggable={false}
          />
          <div className='profile-modal__crop-mask' aria-hidden='true' />
        </div>
        <div className='profile-modal__crop-controls'>
          <label className='profile-modal__crop-label' htmlFor='avatar-crop-zoom'>
            Zoom
          </label>
          <input
            className='profile-modal__crop-range'
            type='range'
            id='avatar-crop-zoom'
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => handleZoom(Number(e.target.value))}
          />
        </div>
        <div className='profile-modal__crop-hint'>
          Arrastra la imagen para centrarla dentro del círculo.
        </div>
      </div>
    </ProfileModalShell>
  )
}
