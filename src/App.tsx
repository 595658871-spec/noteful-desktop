import { useNotebookStore } from '@/store/notebookStore'
import { FileMenu } from '@/components/FileMenu'
import { Toolbar } from '@/components/Toolbar'
import { PDFViewer } from '@/components/PDFViewer'
import { ThumbnailBar } from '@/components/ThumbnailBar'
import { WelcomeScreen } from '@/components/WelcomeScreen'

export default function App() {
  const notebook = useNotebookStore((s) => s.notebook)

  if (!notebook) {
    return <WelcomeScreen />
  }

  return (
    <div className="flex flex-col h-full bg-noteful-bg">
      {/* Top bar */}
      <FileMenu />

      <div className="flex flex-1 overflow-hidden">
        {/* Left: Thumbnails */}
        <ThumbnailBar />

        {/* Center: PDF + Canvas */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <PDFViewer />
        </div>

        {/* Right: Toolbar */}
        <Toolbar />
      </div>

      {/* Bottom: Page indicator */}
      <div className="h-7 bg-gray-800 flex items-center justify-center text-xs text-gray-400 border-t border-gray-700">
        {notebook.pdfPageCount > 0 && (
          <span>
            第 {notebook.currentPage} / {notebook.pdfPageCount} 页
            &nbsp;|&nbsp; {notebook.pdfName ?? '无标题'}
          </span>
        )}
      </div>
    </div>
  )
}
