import { create } from 'zustand'
import type { Notebook, ToolType, PageData, Annotation, Layer } from '@/types'

// ── Helpers ──────────────────────────────────────────────
const uid = () => Math.random().toString(36).slice(2, 11)
const DEFAULT_LAYER: Layer = { id: 'layer-1', name: 'Layer 1', visible: true, locked: false }

function defaultPage(pageNum: number): PageData {
  return { pageNum, annotations: [], layers: [DEFAULT_LAYER] }
}

// ── Store ────────────────────────────────────────────────
interface NotebookState {
  notebook: Notebook | null
  zoom: number
  tool: ToolType
  color: string
  toolSize: number
  isLoading: boolean

  // Notebook actions
  createNotebook: (title: string) => void
  loadPDF: (name: string, dataB64: string, pageCount: number) => void
  closeNotebook: () => void
  setNotebook: (nb: Notebook) => void

  // PDF actions
  setZoom: (z: number) => void
  setCurrentPage: (p: number) => void

  // Tool actions
  setTool: (t: ToolType) => void
  setColor: (c: string) => void
  setToolSize: (s: number) => void

  // Annotation actions
  addAnnotation: (pageNum: number, ann: Annotation) => void
  removeAnnotation: (pageNum: number, annId: string) => void
  updateAnnotation: (pageNum: number, ann: Annotation) => void
  clearPageAnnotations: (pageNum: number) => void

  // Layer actions
  addLayer: (pageNum: number, name: string) => void
  removeLayer: (pageNum: number, layerId: string) => void
  toggleLayerVisibility: (pageNum: number, layerId: string) => void
}

export const useNotebookStore = create<NotebookState>((set, get) => ({
  notebook: null,
  zoom: 100,
  tool: 'pen',
  color: '#000000',
  toolSize: 3,
  isLoading: false,

  // ── Notebook ─────────────────────────────────────────
  createNotebook(title) {
    const nb: Notebook = {
      id: uid(),
      title,
      pdfPageCount: 0,
      pages: {},
      tags: [],
      currentPage: 1,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    set({ notebook: nb })
  },

  loadPDF(name, dataB64, pageCount) {
    set((s) => {
      if (!s.notebook) return s
      const pages: Record<number, PageData> = {}
      for (let i = 1; i <= pageCount; i++) {
        pages[i] = defaultPage(i)
      }
      return {
        notebook: {
          ...s.notebook,
          pdfName: name,
          pdfDataBase64: dataB64,
          pdfPageCount: pageCount,
          currentPage: 1,
          pages,
          updatedAt: Date.now(),
        },
      }
    })
  },

  closeNotebook() {
    set({ notebook: null, zoom: 100 })
  },

  setNotebook(nb) {
    set({ notebook: nb })
  },

  // ── PDF ──────────────────────────────────────────────
  setZoom(z) {
    set({ zoom: Math.max(25, Math.min(300, z)) })
  },

  setCurrentPage(p) {
    set((s) => {
      if (!s.notebook) return s
      return { notebook: { ...s.notebook, currentPage: Math.max(1, Math.min(s.notebook.pdfPageCount, p)) } }
    })
  },

  // ── Tools ────────────────────────────────────────────
  setTool(t) { set({ tool: t }) },
  setColor(c) { set({ color: c }) },
  setToolSize(s) { set({ toolSize: Math.max(1, Math.min(20, s)) }) },

  // ── Annotations ──────────────────────────────────────
  addAnnotation(pageNum, ann) {
    set((s) => {
      if (!s.notebook) return s
      const pages = { ...s.notebook.pages }
      const page = pages[pageNum] ?? defaultPage(pageNum)
      pages[pageNum] = { ...page, annotations: [...page.annotations, ann] }
      return { notebook: { ...s.notebook, pages, updatedAt: Date.now() } }
    })
  },

  removeAnnotation(pageNum, annId) {
    set((s) => {
      if (!s.notebook) return s
      const pages = { ...s.notebook.pages }
      const page = pages[pageNum]
      if (!page) return s
      pages[pageNum] = { ...page, annotations: page.annotations.filter((a) => a.id !== annId) }
      return { notebook: { ...s.notebook, pages, updatedAt: Date.now() } }
    })
  },

  updateAnnotation(pageNum, ann) {
    set((s) => {
      if (!s.notebook) return s
      const pages = { ...s.notebook.pages }
      const page = pages[pageNum]
      if (!page) return s
      pages[pageNum] = {
        ...page,
        annotations: page.annotations.map((a) => (a.id === ann.id ? ann : a)),
      }
      return { notebook: { ...s.notebook, pages, updatedAt: Date.now() } }
    })
  },

  clearPageAnnotations(pageNum) {
    set((s) => {
      if (!s.notebook) return s
      const pages = { ...s.notebook.pages }
      const page = pages[pageNum] ?? defaultPage(pageNum)
      pages[pageNum] = { ...page, annotations: [] }
      return { notebook: { ...s.notebook, pages, updatedAt: Date.now() } }
    })
  },

  // ── Layers ───────────────────────────────────────────
  addLayer(pageNum, name) {
    set((s) => {
      if (!s.notebook) return s
      const pages = { ...s.notebook.pages }
      const page = pages[pageNum] ?? defaultPage(pageNum)
      const layer: Layer = { id: uid(), name, visible: true, locked: false }
      pages[pageNum] = { ...page, layers: [...page.layers, layer] }
      return { notebook: { ...s.notebook, pages, updatedAt: Date.now() } }
    })
  },

  removeLayer(pageNum, layerId) {
    set((s) => {
      if (!s.notebook) return s
      const pages = { ...s.notebook.pages }
      const page = pages[pageNum]
      if (!page || page.layers.length <= 1) return s
      pages[pageNum] = { ...page, layers: page.layers.filter((l) => l.id !== layerId) }
      return { notebook: { ...s.notebook, pages, updatedAt: Date.now() } }
    })
  },

  toggleLayerVisibility(pageNum, layerId) {
    set((s) => {
      if (!s.notebook) return s
      const pages = { ...s.notebook.pages }
      const page = pages[pageNum]
      if (!page) return s
      pages[pageNum] = {
        ...page,
        layers: page.layers.map((l) => (l.id === layerId ? { ...l, visible: !l.visible } : l)),
      }
      return { notebook: { ...s.notebook, pages, updatedAt: Date.now() } }
    })
  },
}))
