import { useEffect, useRef, useCallback } from 'react'
import { fabric } from 'fabric'
import { useNotebookStore } from '@/store/notebookStore'
import type { Annotation } from '@/types'

const uid = () => Math.random().toString(36).slice(2, 11)

interface Props {
  pageNum: number
  canvasRef: React.RefObject<HTMLCanvasElement | null>
}

export function AnnotationCanvas({ pageNum, canvasRef }: Props) {
  const fcRef = useRef<fabric.Canvas | null>(null)

  // ── Initialize / Re-init Fabric canvas when page or PDF canvas changes ──
  useEffect(() => {
    const pdfCanvas = canvasRef.current
    if (!pdfCanvas) return

    // Wait for PDF canvas to have valid dimensions
    if (!pdfCanvas.width || !pdfCanvas.height) {
      const timer = setTimeout(() => {
        // force re-render by triggering state...
      }, 200)
      return
    }

    const w = pdfCanvas.width
    const h = pdfCanvas.height
    const elId = 'ann-layer-' + pageNum

    // Dispose old canvas if exists
    if (fcRef.current) {
      fcRef.current.dispose()
      fcRef.current = null
    }

    // Remove old canvas element if exists
    const oldEl = document.getElementById(elId)
    if (oldEl) oldEl.remove()

    // Create new canvas element
    const canvasEl = document.createElement('canvas')
    canvasEl.id = elId
    canvasEl.width = w
    canvasEl.height = h
    canvasEl.style.position = 'absolute'
    canvasEl.style.top = '0'
    canvasEl.style.left = '0'
    canvasEl.style.pointerEvents = 'auto'
    canvasEl.style.cursor = 'crosshair'

    // Append to the container
    const container = document.getElementById('ann-container-' + pageNum)
    if (!container) {
      console.error('Annotation container not found')
      return
    }
    container.innerHTML = ''
    container.appendChild(canvasEl)

    // Create Fabric canvas
    const fc = new fabric.Canvas(canvasEl, {
      width: w,
      height: h,
      isDrawingMode: true,
      selection: true,
      backgroundColor: 'transparent',
      renderOnAddRemove: true,
    })

    fcRef.current = fc

    // Set up the brush based on current tool
    const store = useNotebookStore.getState()
    setupBrush(fc, store.tool, store.color, store.toolSize)

    // ── Mouse down: configure brush ──
    fc.on('mouse:down', () => {
      const s = useNotebookStore.getState()
      if (s.tool === 'hand') {
        fc.isDrawingMode = false
        fc.selection = true
        return
      }
      if (s.tool === 'eraser') {
        fc.isDrawingMode = false
        fc.selection = false
        return
      }
      if (s.tool === 'text') {
        fc.isDrawingMode = false
        return
      }
      // Pen, highlighter, shapes: enable drawing
      setupBrush(fc, s.tool, s.color, s.toolSize)
      fc.isDrawingMode = true
      fc.selection = false
    })

    // ── Path created (after pen/highlighter stroke) ──
    fc.on('path:created', (e) => {
      const s = useNotebookStore.getState()
      if (s.tool === 'highlighter') {
        (e.path as any).opacity = 0.4
      }
      saveAllAnnotations(fc, pageNum)
    })

    // ── Object added (shapes, text) ──
    fc.on('object:added', () => {
      // Don't save during undo/redo or json loading
    })

    // ── Object modified ──
    fc.on('object:modified', () => {
      saveAllAnnotations(fc, pageNum)
    })

    // ── Eraser: click to remove object ──
    fc.on('mouse:down', function eraseHandler(opt: any) {
      const s = useNotebookStore.getState()
      if (s.tool !== 'eraser') return
      fc.isDrawingMode = false
      const pointer = fc.getPointer(opt.e)
      const obj = fc.getActiveObject()
      if (obj) {
        fc.remove(obj)
        fc.renderAll()
        saveAllAnnotations(fc, pageNum)
        return
      }
      // Find object under pointer
      const all = fc.getObjects()
      for (let i = all.length - 1; i >= 0; i--) {
        if (all[i].containsPoint(pointer)) {
          fc.remove(all[i])
          fc.renderAll()
          saveAllAnnotations(fc, pageNum)
          break
        }
      }
    })

    // ── Text: click to add ──
    fc.on('mouse:down', function textHandler(opt: any) {
      const s = useNotebookStore.getState()
      if (s.tool !== 'text') return
      fc.isDrawingMode = false
      const pointer = fc.getPointer(opt.e)
      const text = new fabric.IText('双击编辑', {
        left: pointer.x,
        top: pointer.y,
        fontSize: s.toolSize * 6,
        fill: s.color,
        fontFamily: 'Microsoft YaHei, Arial, sans-serif',
      })
      fc.add(text)
      fc.setActiveObject(text)
      fc.renderAll()
      saveAllAnnotations(fc, pageNum)
    })

    // ── Keyboard: Delete ──
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
        const active = fc.getActiveObject()
        if (active) {
          fc.remove(active)
          fc.renderAll()
          saveAllAnnotations(fc, pageNum)
        }
      }
    }
    window.addEventListener('keydown', keyHandler)

    // ── Restore saved annotations ──
    restoreSaved(fc, pageNum)

    return () => {
      window.removeEventListener('keydown', keyHandler)
      fc.dispose()
      fcRef.current = null
    }
  }, [pageNum])

  // ── When tool/color/size changes, update brush ──
  useEffect(() => {
    const fc = fcRef.current
    if (!fc) return
    const store = useNotebookStore.getState()
    setupBrush(fc, store.tool, store.color, store.toolSize)
    fc.isDrawingMode = ['pen', 'highlighter'].includes(store.tool)
  }, [useNotebookStore((s) => s.tool), useNotebookStore((s) => s.color), useNotebookStore((s) => s.toolSize)])

  // Hand tool = text selection mode → let clicks through to text layer
  const isSelectMode = useNotebookStore((s) => s.tool === 'hand')

  return (
    <div
      id={'ann-container-' + pageNum}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        pointerEvents: isSelectMode ? 'none' : 'auto',
      }}
    />
  )
}

// ── Helper: configure brush ─────────────────────────────
function setupBrush(fc: fabric.Canvas, tool: string, color: string, size: number) {
  const brush = new fabric.PencilBrush(fc)
  brush.width = Math.max(size * 2.5, 3)  // Minimum 3px for visibility
  brush.color = tool === 'highlighter' ? color + '66' : color
  brush.decimate = 0.5  // fewer points = smoother
  fc.freeDrawingBrush = brush
}

// ── Helper: save all objects ────────────────────────────
function saveAllAnnotations(fc: fabric.Canvas, pageNum: number) {
  const store = useNotebookStore.getState()
  if (!store.notebook) return

  const objects = fc.getObjects()
  const pageData = store.notebook.pages[pageNum]
  const layerId = pageData?.layers[0]?.id ?? 'layer-1'

  const annotations: Annotation[] = objects.map((obj) => ({
    id: (obj as any)._annId ?? uid(),
    type: mapType(obj.type ?? 'path'),
    fabricJSON: JSON.stringify(obj.toJSON()),
    layerId,
    pageNum,
    createdAt: Date.now(),
  }))

  if (annotations.length === 0) {
    store.clearPageAnnotations(pageNum)
    return
  }

  store.clearPageAnnotations(pageNum)
  for (const ann of annotations) {
    store.addAnnotation(pageNum, ann)
  }
}

// ── Helper: restore saved annotations ───────────────────
function restoreSaved(fc: fabric.Canvas, pageNum: number) {
  const store = useNotebookStore.getState()
  if (!store.notebook) return
  const pageData = store.notebook.pages[pageNum]
  if (!pageData || pageData.annotations.length === 0) return
  const visibleIds = new Set(pageData.layers.filter((l) => l.visible).map((l) => l.id))

  // Load all annotations at once
  const objects: any[] = []
  for (const ann of pageData.annotations) {
    if (!visibleIds.has(ann.layerId)) continue
    try {
      objects.push(JSON.parse(ann.fabricJSON))
    } catch { /* skip */ }
  }

  if (objects.length > 0) {
    fc.loadFromJSON({ objects }, () => {
      fc.renderAll()
    })
  }
}

function mapType(fabricType: string): Annotation['type'] {
  switch (fabricType) {
    case 'path': return 'pen'
    case 'rect': return 'rect'
    case 'ellipse': return 'ellipse'
    case 'line': return 'line'
    case 'i-text':
    case 'textbox':
    case 'text': return 'text'
    default: return 'pen'
  }
}
