import { useEffect, useRef, useCallback } from 'react'
import { useNotebookStore } from '@/store/notebookStore'
import * as pdfjsLib from 'pdfjs-dist'
import { AnnotationCanvas } from './AnnotationCanvas'

// PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.js',
  import.meta.url
).toString()

export function PDFViewer() {
  const notebook = useNotebookStore((s) => s.notebook)
  const zoom = useNotebookStore((s) => s.zoom)
  const setCurrentPage = useNotebookStore((s) => s.setCurrentPage)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null)

  const pageNum = notebook?.currentPage ?? 1
  const pdfData = notebook?.pdfDataBase64

  // Load PDF document
  useEffect(() => {
    if (!pdfData) return
    const loadDoc = async () => {
      try {
        // Convert base64 to binary
        const binary = atob(pdfData)
        const bytes = new Uint8Array(binary.length)
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i)
        }
        pdfDocRef.current = await pdfjsLib.getDocument({ data: bytes }).promise
        if (notebook) {
          useNotebookStore.getState().setCurrentPage(1)
        }
      } catch (e: any) {
        console.error('Failed to load PDF:', e)
        alert('PDF 加载失败: ' + (e?.message || e))
      }
    }
    loadDoc()
  }, [pdfData])

  const textLayerRef = useRef<HTMLDivElement>(null)

  // Render current page
  const renderPage = useCallback(async () => {
    const doc = pdfDocRef.current
    const canvas = canvasRef.current
    const textLayer = textLayerRef.current
    if (!doc || !canvas) return

    try {
      const page = await doc.getPage(pageNum)
      const scale = zoom / 100
      const viewport = page.getViewport({ scale })

      canvas.width = viewport.width
      canvas.height = viewport.height

      const ctx = canvas.getContext('2d')!
      await page.render({ canvasContext: ctx, viewport }).promise

      // ── Text layer for selection / copy ──
      if (textLayer) {
        textLayer.innerHTML = ''
        textLayer.style.width = viewport.width + 'px'
        textLayer.style.height = viewport.height + 'px'
        await page.getTextContent().then((textContent) => {
          return pdfjsLib.renderTextLayer({
            textContentSource: textContent,
            container: textLayer,
            viewport,
            textDivs: [],
          }).promise
        }).catch(() => { /* some PDFs have no text layer */ })
      }
    } catch (e) {
      console.error('Render error:', e)
    }
  }, [pageNum, zoom, pdfData])

  useEffect(() => {
    renderPage()
  }, [renderPage])

  // Scroll wheel: zoom
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const handler = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault()
        const store = useNotebookStore.getState()
        const delta = e.deltaY > 0 ? -10 : 10
        store.setZoom(store.zoom + delta)
      }
    }
    el.addEventListener('wheel', handler, { passive: false })
    return () => el.removeEventListener('wheel', handler)
  }, [])

  // Keyboard: page nav
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const store = useNotebookStore.getState()
      if (!store.notebook) return
      const total = store.notebook.pdfPageCount
      if (e.key === 'ArrowDown' || e.key === 'PageDown') {
        store.setCurrentPage(Math.min(total, store.notebook.currentPage + 1))
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
        store.setCurrentPage(Math.max(1, store.notebook.currentPage - 1))
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  if (!notebook) return null

  // No PDF loaded — show blank page placeholder
  if (!pdfData) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-850 text-gray-500">
        <div className="text-center">
          <p className="text-lg mb-2">空白笔记本</p>
          <p className="text-sm">使用「导入 PDF」或直接开始书写</p>
        </div>
      </div>
    )
  }

  const total = notebook.pdfPageCount

  return (
    <div ref={containerRef} className="flex-1 flex flex-col items-center overflow-auto bg-gray-700 p-4">
      {/* Page navigation */}
      {total > 1 && (
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={() => setCurrentPage(pageNum - 1)}
            disabled={pageNum <= 1}
            className="px-3 py-1 text-xs bg-gray-600 rounded disabled:opacity-30"
          >
            ◀ 上一页
          </button>
          <span className="text-xs text-gray-300">
            {pageNum} / {total}
          </span>
          <button
            onClick={() => setCurrentPage(pageNum + 1)}
            disabled={pageNum >= total}
            className="px-3 py-1 text-xs bg-gray-600 rounded disabled:opacity-30"
          >
            下一页 ▶
          </button>
        </div>
      )}

      {/* Page + annotation layer */}
      <div className="relative inline-block shadow-2xl" style={{ position: 'relative' }}>
        {/* PDF layer — positioned normally so container has size */}
        <canvas
          ref={canvasRef}
          style={{ display: 'block' }}
        />

        {/* Text layer — on top for selection/copy */}
        <div
          ref={textLayerRef}
          className="textLayer"
          style={{ position: 'absolute', top: 0, left: 0, zIndex: 3 }}
        />

        {/* Annotation canvas — below text layer for drawing */}
        <div style={{ position: 'absolute', top: 0, left: 0, zIndex: 2 }}>
          <AnnotationCanvas
            pageNum={pageNum}
            canvasRef={canvasRef}
          />
        </div>
      </div>
    </div>
  )
}
