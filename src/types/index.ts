// ── Notebook ─────────────────────────────────────────────
export interface Notebook {
  id: string
  title: string
  pdfName?: string
  pdfDataBase64?: string
  pdfPageCount: number
  pages: Record<number, PageData>
  tags: Tag[]
  currentPage: number
  createdAt: number
  updatedAt: number
}

// ── Page Data ────────────────────────────────────────────
export interface PageData {
  pageNum: number
  annotations: Annotation[]
  layers: Layer[]
}

// ── Annotation ───────────────────────────────────────────
export interface Annotation {
  id: string
  type: 'pen' | 'highlighter' | 'text' | 'rect' | 'ellipse' | 'line' | 'image'
  fabricJSON: string
  layerId: string
  pageNum: number
  createdAt: number
}

// ── Layer ────────────────────────────────────────────────
export interface Layer {
  id: string
  name: string
  visible: boolean
  locked: boolean
}

// ── Tag ──────────────────────────────────────────────────
export interface Tag {
  id: string
  name: string
  color: string
}

// ── Tool ─────────────────────────────────────────────────
export type ToolType =
  | 'pen'
  | 'highlighter'
  | 'eraser'
  | 'text'
  | 'rect'
  | 'ellipse'
  | 'line'
  | 'hand'
  | 'lasso'

export interface ToolState {
  active: ToolType
  color: string
  size: number
  opacity: number
}

// ── Electron API ─────────────────────────────────────────
export interface ElectronAPI {
  openPDF: () => Promise<{ path: string; name: string; data: string } | null>
  saveNotebook: (data: { name: string; json: string }) => Promise<string | null>
  openNotebook: () => Promise<{ path: string; json: string } | null>
  exportPDF: (data: { defaultName: string }) => Promise<string | null>
  writePDF: (data: { path: string; data: string }) => Promise<boolean>
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
