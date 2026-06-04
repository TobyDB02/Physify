import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.mjs
// │
process.env.APP_ROOT = path.join(__dirname, '..')

// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, 'public') : RENDERER_DIST

let win: BrowserWindow | null

const SPOTIFY_DESKTOP_USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

function isSpotifyElectronUrl(url: string) {
  return url.startsWith('http://127.0.0.1:5050/api/spotify/login') ||
    url.startsWith('http://127.0.0.1:5050/api/spotify/callback') ||
    url.startsWith('https://accounts.spotify.com/')
}

function isSpotifyWebPlayerUrl(url: string) {
  return url.startsWith('https://open.spotify.com/')
}

function getSpotifyAppUri(url: string) {
  try {
    const spotifyUrl = new URL(url)
    const [type, id] = spotifyUrl.pathname.split('/').filter(Boolean)

    if (!type || !id) {
      return 'spotify:'
    }

    const supportedSpotifyTypes = new Set([
      'album',
      'artist',
      'episode',
      'playlist',
      'show',
      'track',
    ])

    if (!supportedSpotifyTypes.has(type)) {
      return 'spotify:'
    }

    return `spotify:${type}:${id}`
  } catch {
    return 'spotify:'
  }
}

async function openSpotifyAppOrWebPlayer(url: string) {
  if (!isSpotifyWebPlayerUrl(url)) {
    await shell.openExternal(url)
    return
  }

  try {
    await shell.openExternal(getSpotifyAppUri(url))
  } catch {
    await shell.openExternal(url)
  }
}

function runCommand(command: string, args: string[]) {
  return new Promise<void>((resolve, reject) => {
    execFile(command, args, (error) => {
      if (error) {
        reject(error)
        return
      }

      resolve()
    })
  })
}

async function runAppleScript(script: string) {
  await runCommand('osascript', ['-e', script])
}

async function runPowerShell(script: string) {
  await runCommand('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', script])
}

async function runLinuxMediaCommand(action: 'play-pause' | 'next' | 'previous') {
  const playerctlCommand = action === 'play-pause'
    ? 'play-pause'
    : action === 'next'
      ? 'next'
      : 'previous'

  await runCommand('playerctl', [playerctlCommand])
}

async function sendMediaCommand(action: 'play-pause' | 'next' | 'previous') {
  if (process.platform === 'darwin') {
    const macMediaKeyCode = action === 'play-pause'
      ? '16'
      : action === 'next'
        ? '17'
        : '18'

    await runAppleScript(`tell application "System Events" to key code ${macMediaKeyCode} using {command down}`)
    return
  }

  if (process.platform === 'win32') {
    const virtualKey = action === 'play-pause'
      ? '0xB3'
      : action === 'next'
        ? '0xB0'
        : '0xB1'

    await runPowerShell(`
      Add-Type -TypeDefinition '[DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);' -Name Keyboard -Namespace Win32;
      [Win32.Keyboard]::keybd_event(${virtualKey},0,0,[UIntPtr]::Zero);
      [Win32.Keyboard]::keybd_event(${virtualKey},0,2,[UIntPtr]::Zero);
    `)
    return
  }

  if (process.platform === 'linux') {
    await runLinuxMediaCommand(action)
    return
  }

  throw new Error(`Media controls are not supported on ${process.platform}`)
}

function createWindow() {
  win = new BrowserWindow({
    icon: path.join(process.env.VITE_PUBLIC, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  win.webContents.setUserAgent(SPOTIFY_DESKTOP_USER_AGENT)

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isSpotifyWebPlayerUrl(url)) {
      void openSpotifyAppOrWebPlayer(url)
      return { action: 'deny' }
    }

    if (!isSpotifyElectronUrl(url)) {
      shell.openExternal(url)
      return { action: 'deny' }
    }

    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        width: 1280,
        height: 720,
        webPreferences: {
          preload: path.join(__dirname, 'preload.mjs'),
        },
      },
    }
  })

  win.webContents.on('did-create-window', (childWindow) => {
    childWindow.webContents.setUserAgent(SPOTIFY_DESKTOP_USER_AGENT)

    childWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (isSpotifyWebPlayerUrl(url)) {
        void openSpotifyAppOrWebPlayer(url)
        return { action: 'deny' }
      }

      if (!isSpotifyElectronUrl(url)) {
        shell.openExternal(url)
        return { action: 'deny' }
      }

      return { action: 'allow' }
    })

    childWindow.webContents.on('will-navigate', (event, url) => {
      if (isSpotifyElectronUrl(url)) return

      if (isSpotifyWebPlayerUrl(url)) {
        event.preventDefault()
        void openSpotifyAppOrWebPlayer(url)
        return
      }

      event.preventDefault()
      shell.openExternal(url)
    })
  })

  win.webContents.on('will-navigate', (event, url) => {
    const isAppUrl = VITE_DEV_SERVER_URL
      ? url.startsWith(VITE_DEV_SERVER_URL)
      : url.startsWith('file://')

    if (isAppUrl || isSpotifyElectronUrl(url)) return

    if (isSpotifyWebPlayerUrl(url)) {
      event.preventDefault()
      void openSpotifyAppOrWebPlayer(url)
      return
    }

    event.preventDefault()
    shell.openExternal(url)
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  ipcMain.handle('open-external', async (_event, url: string) => {
    if (isSpotifyWebPlayerUrl(url)) {
      await openSpotifyAppOrWebPlayer(url)
      return
    }

    await shell.openExternal(url)
  })

  ipcMain.handle('media-play-pause', async () => {
    await sendMediaCommand('play-pause')
  })

  ipcMain.handle('media-next', async () => {
    await sendMediaCommand('next')
  })

  ipcMain.handle('media-previous', async () => {
    await sendMediaCommand('previous')
  })

  createWindow()
})
