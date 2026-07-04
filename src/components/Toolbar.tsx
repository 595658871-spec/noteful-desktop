import { useNotebookStore } from '@/store/notebookStore'
import type { ToolType } from '@/types'
import {
  Pen, Highlighter, Eraser, Type, Square, Circle, Minus,
  MousePointer2, MousePointer, Undo2, Redo2, Trash2,
} from 'lucide-react'

const COLORS = ['#000000', '#FF0000', '#0066FF', '#00AA00', '#FF9900', '#9900FF', '#FF00AA', '#00CCCC']
const SIZES = [1, 2, 3, 5, 8, 12]

const TOOLS: { id: ToolType; icon: typeof Pen; label: string }[] = [
  { id: 'pen', icon: Pen, label: '钢笔' },
  { id: 'highlighter', icon: Highlighter, label: '荧光笔' },
  { id: 'eraser', icon: Eraser, label: '橡皮' },
  { id: 'text', icon: Type, label: '文字' },
  { id: 'rect', icon: Square, label: '矩形' },
  { id: 'ellipse', icon: Circle, label: '椭圆' },
  { id: 'line', icon: Minus, label: '直线' },
  { id: 'hand', icon: MousePointer2, label: '移动' },
]

export function Toolbar() {
  const tool = useNotebookStore((s) => s.tool)
  const color = useNotebookStore((s) => s.color)
  const size = useNotebookStore((s) => s.toolSize)
  const setTool = useNotebookStore((s) => s.setTool)
  const setColor = useNotebookStore((s) => s.setColor)
  const setToolSize = useNotebookStore((s) => s.setToolSize)
  const notebook = useNotebookStore((s) => s.notebook)

  const clearPage = useNotebookStore((s) => s.clearPageAnnotations)

  return (
    <div className="w-[68px] bg-noteful-toolbar flex flex-col items-center py-2 gap-1 border-l border-gray-700 overflow-y-auto">
      {/* Drawing tools */}
      {TOOLS.map((t) => (
        <button
          key={t.id}
          className={`tool-btn ${tool === t.id ? 'active' : ''}`}
          onClick={() => setTool(t.id)}
          title={t.label}
        >
          <t.icon size={20} />
          <span>{t.label}</span>
        </button>
      ))}

      <div className="w-10 h-px bg-gray-600 my-2" />

      {/* Color picker */}
      <div className="flex flex-col gap-1">
        {COLORS.map((c) => (
          <button
            key={c}
            className={`w-6 h-6 rounded-full border-2 transition-transform ${
              color === c ? 'border-white scale-110' : 'border-transparent'
            }`}
            style={{ backgroundColor: c }}
            onClick={() => setColor(c)}
          />
        ))}
      </div>

      <div className="w-10 h-px bg-gray-600 my-2" />

      {/* Size picker */}
      {SIZES.map((s) => (
        <button
          key={s}
          className={`tool-btn ${size === s ? 'active' : ''}`}
          onClick={() => setToolSize(s)}
          title={`粗细 ${s}`}
        >
          <div
            className="rounded-full bg-white"
            style={{ width: Math.min(s * 3, 20), height: Math.min(s * 3, 20) }}
          />
          <span>{s}</span>
        </button>
      ))}

      <div className="w-10 h-px bg-gray-600 my-2" />

      {/* Actions */}
      <button className="tool-btn" onClick={() => {}} title="撤销">
        <Undo2 size={18} />
        <span>撤销</span>
      </button>
      <button className="tool-btn" onClick={() => {}} title="重做">
        <Redo2 size={18} />
        <span>重做</span>
      </button>
      <button
        className="tool-btn text-red-400"
        onClick={() => {
          if (notebook && confirm('清除当前页所有批注？')) {
            clearPage(notebook.currentPage)
          }
        }}
        title="清除批注"
      >
        <Trash2 size={18} />
        <span>清除</span>
      </button>
    </div>
  )
}
