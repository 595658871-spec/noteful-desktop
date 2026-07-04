import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  openPDF: () => ipcRenderer.invoke('dialog:openPDF'),
  saveNotebook: (data: { name: string; json: string }) =>
    ipcRenderer.invoke('dialog:saveNotebook', data),
  openNotebook: () => ipcRenderer.invoke('dialog:openNotebook'),
  exportPDF: (data: { defaultName: string }) =>
    ipcRenderer.invoke('dialog:exportPDF', data),
  writePDF: (data: { path: string; data: string }) =>
    ipcRenderer.invoke('file:writePDF', data),
})
