import { useState } from 'react'
import { useNotebookStore } from '@/store/notebookStore'
import { FileText, Plus, FolderOpen } from 'lucide-react'

export function WelcomeScreen() {
  const createNotebook = useNotebookStore((s) => s.createNotebook)
  const loadPDF = useNotebookStore((s) => s.loadPDF)
  const setNotebook = useNotebookStore((s) => s.setNotebook)
  const [title, setTitle] = useState('')
  const [showCreate, setShowCreate] = useState(false)

  function handleImportPDF() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.pdf'
    input.onchange = async () => {
      const file = input.files?.[0]
      if (!file) return
      try {
        // Read as ArrayBuffer (most reliable)
        const arrayBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
          const r = new FileReader()
          r.onload = () => resolve(r.result as ArrayBuffer)
          r.onerror = () => reject(r.error)
          r.readAsArrayBuffer(file)
        })
        // Also keep base64 for storage
        const b64 = await new Promise<string>((resolve, reject) => {
          const r = new FileReader()
          r.onload = () => resolve((r.result as string).split(',')[1])
          r.onerror = () => reject(r.error)
          r.readAsDataURL(file)
        })
        const { getDocument } = await import('pdfjs-dist')
        const doc = await getDocument({ data: new Uint8Array(arrayBuf) }).promise
        createNotebook(file.name.replace(/\.pdf$/i, ''))
        loadPDF(file.name, b64, doc.numPages)
      } catch (err: any) {
        alert('PDF 解析失败: ' + (err?.message || err))
      }
    }
    input.click()
  }

  function handleOpenNotebook() {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.noteful'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = () => {
        try {
          const nb = JSON.parse(reader.result as string)
          setNotebook(nb)
        } catch { alert('无法读取该文件') }
      }
      reader.readAsText(file)
    }
    input.click()
  }

  async function handleCreateNotebook() {
    createNotebook(title || '无标题笔记本')
  }

  return (
    <div className="flex flex-col items-center justify-center h-full bg-noteful-bg text-white gap-6">
      <div className="text-center mb-4">
        <h1 className="text-4xl font-bold mb-2">
          <span className="text-white">Note</span>
          <span className="text-noteful-gold">ful</span>
        </h1>
        <p className="text-gray-400 text-lg">Desktop Edition — PDF 批注 · 手写笔记</p>
      </div>

      <div className="flex gap-4">
        <button
          onClick={handleImportPDF}
          className="flex flex-col items-center gap-2 px-8 py-6 bg-blue-600 hover:bg-blue-500 rounded-xl transition-colors"
        >
          <FileText size={36} />
          <span className="font-medium">导入 PDF</span>
          <span className="text-xs text-blue-200">开始批注</span>
        </button>

        <button
          onClick={() => setShowCreate(true)}
          className="flex flex-col items-center gap-2 px-8 py-6 bg-green-600 hover:bg-green-500 rounded-xl transition-colors"
        >
          <Plus size={36} />
          <span className="font-medium">新建笔记本</span>
          <span className="text-xs text-green-200">空白笔记本</span>
        </button>

        <button
          onClick={handleOpenNotebook}
          className="flex flex-col items-center gap-2 px-8 py-6 bg-purple-600 hover:bg-purple-500 rounded-xl transition-colors"
        >
          <FolderOpen size={36} />
          <span className="font-medium">打开笔记本</span>
          <span className="text-xs text-purple-200">.noteful 文件</span>
        </button>
      </div>

      {/* Create dialog */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowCreate(false)}>
          <div className="bg-gray-800 rounded-xl p-6 w-96" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold mb-4">新建笔记本</h2>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="笔记本名称"
              className="w-full px-3 py-2 bg-gray-700 rounded-lg border border-gray-600 text-white mb-4 outline-none focus:border-blue-500"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') { handleCreateNotebook(); setShowCreate(false) }
              }}
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowCreate(false)} className="px-4 py-2 bg-gray-600 hover:bg-gray-500 rounded-lg">取消</button>
              <button onClick={() => { handleCreateNotebook(); setShowCreate(false) }} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg">创建</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
