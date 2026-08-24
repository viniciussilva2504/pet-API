/**
 * Captura as screenshots e o GIF de demonstração usados no README principal.
 *
 * Pré-requisitos (a correr em paralelo, numa outra shell):
 *   - Backend:  cd backend  && venv\Scripts\activate && python manage.py runserver
 *   - Frontend: cd frontend && npm run dev
 *   - Dados de demo: cd backend && python manage.py seed_demo_data
 *       (idempotente — cria as contas demo_manager / demo_groomer, senha Demo12345!)
 *
 * Uso:
 *   cd scripts/capture
 *   npm install
 *   npm run capture
 *
 * Variáveis de ambiente opcionais:
 *   BASE_URL        (default http://localhost:5173)
 *   OUT_DIR          onde gravar os .png (default ../../docs/screenshots)
 *   GIF_PATH         onde gravar o .gif  (default ../../docs/demo.gif)
 *   SKIP_GIF=1       salta a gravação de vídeo / conversão para GIF (só screenshots)
 *
 * Requer o Chrome instalado na máquina (usa channel:'chrome' do Playwright —
 * não descarrega um Chromium à parte) e o `ffmpeg` no PATH para o GIF.
 */
import { chromium } from 'playwright'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdir, readdir, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const run = promisify(execFile)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '..', '..')

const BASE_URL = process.env.BASE_URL || 'http://localhost:5173'
const OUT_DIR = process.env.OUT_DIR || path.join(REPO_ROOT, 'docs', 'screenshots')
const GIF_PATH = process.env.GIF_PATH || path.join(REPO_ROOT, 'docs', 'demo.gif')
const SKIP_GIF = process.env.SKIP_GIF === '1'
const VIEWPORT = { width: 1440, height: 900 }
const DEMO_USER = { username: 'demo_manager', password: 'Demo12345!' }

const VIDEO_DIR = path.join(REPO_ROOT, 'scripts', 'capture', '.tmp-video')

const SCREEN_HOLD_MS = 5000 // cada tela fica visível pelo menos este tempo no vídeo/GIF

async function settle(page, holdMs = SCREEN_HOLD_MS) {
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(holdMs)
}

async function shot(page, name) {
  const file = path.join(OUT_DIR, `${name}.png`)
  await page.screenshot({ path: file })
  console.log(`  ✓ ${name}.png`)
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  if (!SKIP_GIF) await mkdir(VIDEO_DIR, { recursive: true })

  const browser = await chromium.launch({ channel: 'chrome', headless: false })
  const context = await browser.newContext({
    viewport: VIEWPORT,
    recordVideo: SKIP_GIF ? undefined : { dir: VIDEO_DIR, size: VIEWPORT },
  })
  const page = await context.newPage()

  try {
    console.log('Login...')
    await page.goto(`${BASE_URL}/login`)
    await settle(page)
    await shot(page, 'login')

    const loginForm = page.locator('form').first()
    await loginForm.locator('input:not([type="password"])').fill(DEMO_USER.username)
    await loginForm.locator('input[type="password"]').fill(DEMO_USER.password)
    await loginForm.locator('button[type="submit"]').click()
    await page.waitForURL(`${BASE_URL}/`)
    await settle(page)
    await shot(page, 'dashboard')

    console.log('GroomingTime...')
    await page.goto(`${BASE_URL}/groomingtime`)
    await settle(page)
    await shot(page, 'groomingtime-painel')

    await page.getByRole('button', { name: 'Cadastro' }).click()
    await settle(page)
    await shot(page, 'groomingtime-cadastro')

    await page.getByRole('button', { name: 'Mensagens' }).click()
    await settle(page)
    // Seleciona um cliente da lista (criado pelo seed_demo_data) para mostrar uma conversa real.
    const demoClient = page.getByText('Joao Silva', { exact: true }).first()
    if (await demoClient.count()) {
      await demoClient.click()
      await settle(page)
    }
    await shot(page, 'groomingtime-mensagens')

    await page.getByRole('button', { name: 'Histórico' }).click()
    await settle(page)
    await shot(page, 'groomingtime-historico')

    await page.getByRole('button', { name: 'Dados de Atendimento' }).click()
    await settle(page)
    await page.waitForSelector('svg rect', { timeout: 5000 }).catch(() => {})
    await shot(page, 'groomingtime-performance')

    console.log('Gestão e análise...')
    await page.goto(`${BASE_URL}/settings`)
    await settle(page)
    await shot(page, 'settings')

    await page.goto(`${BASE_URL}/matrix`)
    await settle(page)
    await shot(page, 'matrix')

    await page.goto(`${BASE_URL}/analytics`)
    await settle(page)
    await shot(page, 'analytics')
  } finally {
    await context.close()
    await browser.close()
  }

  if (SKIP_GIF) {
    console.log('SKIP_GIF=1 — a saltar gravação do GIF.')
    return
  }

  console.log('A converter vídeo em GIF...')
  const [videoFile] = (await readdir(VIDEO_DIR)).filter((f) => f.endsWith('.webm'))
  if (!videoFile) {
    console.warn('Nenhum vídeo encontrado — a saltar o GIF.')
    return
  }
  const videoPath = path.join(VIDEO_DIR, videoFile)
  const palettePath = path.join(VIDEO_DIR, 'palette.png')

  // fps mais baixo do que o padrão (10) porque agora cada tela fica parada
  // por SCREEN_HOLD_MS — não há ganho em amostrar um frame estático a 10fps,
  // e isso mantém o tamanho do ficheiro razoável com o vídeo bem mais longo.
  const GIF_FPS = 6
  await run('ffmpeg', ['-y', '-i', videoPath, '-vf', `fps=${GIF_FPS},scale=960:-1:flags=lanczos,palettegen`, palettePath])
  await run('ffmpeg', ['-y', '-i', videoPath, '-i', palettePath,
    '-filter_complex', `fps=${GIF_FPS},scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse`,
    GIF_PATH])
  console.log(`  ✓ ${path.relative(REPO_ROOT, GIF_PATH)}`)

  await rm(VIDEO_DIR, { recursive: true, force: true })
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
