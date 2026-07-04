import { app, BrowserWindow, ipcMain, dialog, Menu } from 'electron'
import path from 'path'
import fs from 'fs'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: 'Noteful Desktop',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    icon: path.join(__dirname, '../public/icon.png'),
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

// ── IPC Handlers ─────────────────────────────────────────────

ipcMain.handle('dialog:openPDF', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: '导入 PDF',
    filters: [
      { name: 'PDF 文件', extensions: ['pdf'] },
      { name: '所有支持的格式', extensions: ['pdf', 'ppt', 'pptx', 'doc', 'docx'] },
    ],
    properties: ['openFile'],
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const filePath = result.filePaths[0]
  const buffer = fs.readFileSync(filePath)
  return {
    path: filePath,
    name: path.basename(filePath),
    data: buffer.toString('base64'),
  }
})

ipcMain.handle('dialog:saveNotebook', async (_event, data: { name: string; json: string }) => {
  const result = await dialog.showSaveDialog(mainWindow!, {
    title: '保存笔记本',
    defaultPath: data.name + '.noteful',
    filters: [{ name: 'Noteful 笔记本', extensions: ['noteful'] }],
  })
  if (result.canceled || !result.filePath) return null
  fs.writeFileSync(result.filePath, data.json, 'utf-8')
  return result.filePath
})

ipcMain.handle('dialog:openNotebook', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: '打开笔记本',
    filters: [{ name: 'Noteful 笔记本', extensions: ['noteful'] }],
    properties: ['openFile'],
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const content = fs.readFileSync(result.filePaths[0], 'utf-8')
  return { path: result.filePaths[0], json: content }
})

ipcMain.handle('dialog:exportPDF', async (_event, data: { defaultName: string }) => {
  const result = await dialog.showSaveDialog(mainWindow!, {
    title: '导出 PDF',
    defaultPath: data.defaultName,
    filters: [{ name: 'PDF 文件', extensions: ['pdf'] }],
  })
  if (result.canceled || !result.filePath) return null
  return result.filePath
})

ipcMain.handle('file:writePDF', async (_event, data: { path: string; data: string }) => {
  const buffer = Buffer.from(data, 'base64')
  fs.writeFileSync(data.path, buffer)
  return true
})

// ── App Lifecycle ────────────────────────────────────────────

app.whenReady().then(() => {
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
