import { execFileSync, execSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(__dirname, '..')
const OUT = join(ROOT, 'dist-ext')
const BASE_OUT = join(OUT, 'base')

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

console.log('[ext] Building Vite bundle with relative base (./)...')
execSync('npx vite build --outDir dist-ext/base', {
  cwd: ROOT,
  stdio: 'inherit',
  env: { ...process.env, VITE_BASE: './' },
})

// Strip inline <script> (beforeinstallprompt) and PWA manifest link for strict MV3 CSP
const htmlPath = join(BASE_OUT, 'index.html')
let html = readFileSync(htmlPath, 'utf8')
html = html.replace(/<script>[\s\S]*?<\/script>\s*/gi, '')
html = html.replace(/<link[^>]+rel=["']manifest["'][^>]*>\s*/gi, '')
writeFileSync(htmlPath, html, 'utf8')

// Remove web-only PWA files from extension bundles
for (const file of ['sw.js', 'manifest.webmanifest']) {
  const p = join(BASE_OUT, file)
  if (existsSync(p)) rmSync(p, { force: true })
}

function zipDir(srcDir, zipPath) {
  if (existsSync(zipPath)) rmSync(zipPath, { force: true })
  if (process.platform === 'win32') {
    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `Compress-Archive -Path "${srcDir}\\*" -DestinationPath "${zipPath}" -Force`,
      ],
      { stdio: 'inherit' },
    )
  } else {
    execSync(`cd "${srcDir}" && zip -rq "${zipPath}" .`, { stdio: 'inherit' })
  }
}

for (const target of ['chrome', 'firefox']) {
  const dir = join(OUT, target)
  cpSync(BASE_OUT, dir, { recursive: true })
  cpSync(join(__dirname, 'icons'), join(dir, 'icons'), { recursive: true })
  cpSync(join(__dirname, `manifest.${target}.json`), join(dir, 'manifest.json'))
  cpSync(join(__dirname, 'background.js'), join(dir, 'background.js'))
  const zipPath = join(OUT, `NewNewz-${target}.zip`)
  zipDir(dir, zipPath)
  console.log(`[ext] Built ${target}: ${dir} & ${zipPath}`)
}

rmSync(BASE_OUT, { recursive: true, force: true })
console.log('[ext] Done!')
