import { useNotebookStore } from '@/store/notebookStore'
import { FileDown, Save, X, ZoomIn, ZoomOut, FileText } from 'lucide-react'

export function FileMenu() {
  const notebook = useNotebookStore((s) => s.notebook)
  const zoom = useNotebookStore((s) => s.zoom)
  const setZoom = useNotebookStore((s) => s.setZoom)
  const closeNotebook = useNotebookStore((s) => s.closeNotebook)
  const loadPDF = useNotebookStore((s) => s.loadPDF)
  const setNotebook = useNotebookStore((s) => s.setNotebook)

  function handleSave() {
    if (!notebook) return
    const json = JSON.stringify(notebook, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = (notebook.title || 'notebook') + '.noteful'
    a.click()
    URL.revokeObjectURL(url)
  }

  function handleOpen() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.noteful'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try { setNotebook(JSON.parse(reader.result as string)) }
        catch { alert('无法读取该文件') }
      }
      reader.readAsText(file)
    }
    input.click()
  }

  function handleImportPDF() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.pdf'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file || !notebook) return
      const reader = new FileReader()
      reader.onload = async () => {
        const b64 = (reader.result as string).split(',')[1]
        const { getDocument } = await import('pdfjs-dist')
        const doc = await getDocument({ data: atob(b64) }).promise
        loadPDF(file.name, b64, doc.numPages)
      }
      reader.readAsDataURL(file)
    }
    input.click()
  }

  return (
    <div className="h-10 bg-noteful-toolbar flex items-center px-3 gap-1 border-b border-gray-700 select-none">
      {/* App icon */}
      <div className="flex items-center gap-2 mr-4">
        <FileText size={18} className="text-noteful-gold" />
        <span className="font-bold text-sm">
          <span className="text-white">Note</span>
          <span className="text-noteful-gold">ful</span>
        </span>
      </div>

      <span className="text-xs text-gray-500 mr-2">|</span>

      {/* File buttons */}
      <button onClick={handleImportPDF} className="px-3 py-1 text-xs bg-blue-600 hover:bg-blue-500 rounded transition-colors">
        导入 PDF
      </button>
      <button onClick={handleOpen} className="px-3 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors">
        打开
      </button>
      <button onClick={handleSave} className="px-3 py-1 text-xs bg-green-700 hover:bg-green-600 rounded transition-colors flex items-center gap-1">
        <Save size={12} />
        保存
      </button>

      <div className="flex-1" />

      {/* Zoom controls */}
      <div className="flex items-center gap-1">
        <button onClick={() => setZoom(zoom - 10)} className="p-1 hover:bg-white/10 rounded">
          <ZoomOut size={15} />
        </button>
        <span className="text-xs w-12 text-center">{zoom}%</span>
        <button onClick={() => setZoom(zoom + 10)} className="p-1 hover:bg-white/10 rounded">
          <ZoomIn size={15} />
        </button>
      </div>

      <span className="text-xs text-gray-500 mx-2">|</span>

      <button onClick={closeNotebook} className="p-1 hover:bg-red-500/20 rounded text-red-400" title="关闭">
        <X size={16} />
      </button>
    </div>
  )
}
