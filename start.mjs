import { spawn } from 'child_process'
import { createServer } from 'vite'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ELECTRON = path.join(__dirname, 'node_modules', 'electron', 'dist', 'electron.exe')
const MAIN = path.join(__dirname, 'dist-electron', 'main.js')

// Step 1: Start Vite dev server
const server = await createServer({
  configFile: path.join(__dirname, 'vite.config.ts'),
  plugins: [
    (await import('@vitejs/plugin-react')).default(),
  ],
})

await server.listen()
server.printUrls()

// Step 2: Launch Electron
const electronProc = spawn(ELECTRON, [MAIN], {
  stdio: 'inherit',
  env: {
    ...process.env,
    VITE_DEV_SERVER_URL: 'http://localhost:5173',
  },
})

electronProc.on('close', (code) => {
  server.close()
  process.exit(code ?? 0)
})

electronProc.on('error', (err) => {
  console.error('Electron error:', err)
  server.close()
  process.exit(1)
})
