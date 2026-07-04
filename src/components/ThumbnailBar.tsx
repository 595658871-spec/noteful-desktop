import { useEffect, useRef, useCallback, useState } from 'react'
import { useNotebookStore } from '@/store/notebookStore'
import * as pdfjsLib from 'pdfjs-dist'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export function ThumbnailBar() {
  const notebook = useNotebookStore((s) => s.notebook)
  const currentPage = useNotebookStore((s) => s.notebook?.currentPage ?? 1)
  const setCurrentPage = useNotebookStore((s) => s.setCurrentPage)
  const [thumbnails, setThumbnails] = useState<string[]>([])
  const [collapsed, setCollapsed] = useState(false)
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null)

  const pdfData = notebook?.pdfDataBase64
  const pageCount = notebook?.pdfPageCount ?? 0

  // Generate thumbnails
  useEffect(() => {
    if (!pdfData || pageCount === 0) return

    const generate = async () => {
      if (!pdfDocRef.current) {
        const binary = atob(pdfData)
        const bytes = new Uint8Array(binary.length)
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
        pdfDocRef.current = await pdfjsLib.getDocument({ data: bytes }).promise
      }

      const th: string[] = []
      for (let i = 1; i <= Math.min(pageCount, 50); i++) {
        const page = await pdfDocRef.current.getPage(i)
        const viewport = page.getViewport({ scale: 0.18 })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        await page.render({
          canvasContext: canvas.getContext('2d')!,
          viewport,
        }).promise
        th.push(canvas.toDataURL())
      }
      setThumbnails(th)
    }

    generate()
  }, [pdfData, pageCount])

  if (!notebook || pageCount <= 1) return null

  if (collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="w-6 bg-gray-800 hover:bg-gray-700 flex items-center justify-center border-r border-gray-700 transition-colors"
      >
        <ChevronRight size={14} className="text-gray-400" />
      </button>
    )
  }

  return (
    <div className="w-[150px] bg-noteful-sidebar border-r border-gray-700 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-2 py-1.5 border-b border-gray-700">
        <span className="text-[11px] text-gray-400">缩略图</span>
        <button onClick={() => setCollapsed(true)} className="p-0.5 hover:bg-white/10 rounded">
          <ChevronLeft size={14} className="text-gray-400" />
        </button>
      </div>

      {/* Thumbnail list */}
      <div className="flex-1 overflow-y-auto p-1">
        {thumbnails.map((src, i) => {
          const pn = i + 1
          const isActive = pn === currentPage
          return (
            <button
              key={pn}
              onClick={() => setCurrentPage(pn)}
              className={`w-full mb-1 rounded border-2 transition-colors ${
                isActive ? 'border-blue-500' : 'border-transparent hover:border-gray-500'
              }`}
            >
              <img src={src} alt={`Page ${pn}`} className="w-full block" />
              <span className="text-[10px] text-gray-400 block text-center py-0.5">{pn}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
