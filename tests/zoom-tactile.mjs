// Test sur une page de premier niveau : un iframe ne mesure pas le zoom du navigateur.
// Démarrer Vite, puis : node tests/zoom-tactile.mjs http://127.0.0.1:5174/
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { setTimeout as attendre } from 'node:timers/promises'

const adresse = new URL(process.argv[2])
adresse.searchParams.set('essai', 'zoom-tactile')
const executable = process.env.CHROME ?? (process.platform === 'darwin'
  ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'chromium')
const profil = await mkdtemp(join(tmpdir(), 'zoom-tactile-'))
const chrome = spawn(executable, [
  '--headless', '--enable-unsafe-swiftshader', '--remote-debugging-pipe', `--user-data-dir=${profil}`,
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'], timeout: 30000 })
const fermeture = once(chrome, 'exit')

// Le protocole DevTools injecte les contacts avant que le navigateur ne décide
// de zoomer. Les événements synthétiques envoyés au DOM ne le permettent pas.
let id = 0
let tampon = ''
let sessionId
async function envoyer(method, params = {}) {
  chrome.stdio[3].write(JSON.stringify({ id: ++id, method, params, sessionId }) + '\0')
  for (;;) {
    if (!tampon.includes('\0')) {
      const [bloc] = await Promise.race([once(chrome.stdio[4], 'data'), fermeture])
      assert.ok(Buffer.isBuffer(bloc), 'Chrome interrompu')
      tampon += bloc.toString()
      continue
    }
    const fin = tampon.indexOf('\0')
    const message = JSON.parse(tampon.slice(0, fin))
    tampon = tampon.slice(fin + 1)
    if (message.id !== id) continue
    assert.ifError(message.error)
    return message.result
  }
}
async function lire(expression) {
  const { result, exceptionDetails } = await envoyer('Runtime.evaluate', { expression, returnByValue: true })
  assert.ifError(exceptionDetails)
  return result.value
}
const toucher = (type, ...points) => envoyer('Input.dispatchTouchEvent', {
  type, touchPoints: points.map(([x, y], id) => ({ x, y, id })),
})
async function ecarter(x, y) {
  await toucher('touchStart', [x, y], [x, y + 40])
  for (let i = 1; i <= 9; i++) {
    await toucher('touchMove', [x, y - i * 10], [x, y + 40 + i * 6])
    await attendre(20)
  }
  await toucher('touchEnd')
  await attendre(300)
  assert.equal(await lire('visualViewport.scale'), 1, `Zoom de page à ${x}, ${y}`)
}
try {
  const { targetId } = await envoyer('Target.createTarget', { url: 'about:blank' })
  sessionId = (await envoyer('Target.attachToTarget', { targetId, flatten: true })).sessionId
  await envoyer('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  await envoyer('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await envoyer('Page.navigate', { url: adresse.href })
  while (!await lire(`document.querySelectorAll('.plus').length === 2`)) await attendre(100)
  const [x, y] = await lire(`(() => {
    const bouton = document.querySelector('#zoom-in')
    window.clics = 0
    bouton.addEventListener('click', () => clics++)
    window.distance = () => {
      const [a, b] = Array.from(document.querySelectorAll('.plus'), p => p.getBoundingClientRect())
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    const r = bouton.getBoundingClientRect()
    return [r.x + r.width / 2, r.y + r.height / 2]
  })()`)
  await ecarter(x, y)
  await ecarter(x - 20, y)
  const avant = await lire('distance()')
  await ecarter(102, 380)
  const apres = await lire('distance()')
  assert.ok(apres > avant, 'Le pincement doit agrandir la maquette')
  for (let i = 0; i < 2; i++) {
    await toucher('touchStart', [x, y])
    await toucher('touchEnd')
    await attendre(85)
  }
  await attendre(400)
  assert.equal(await lire('clics'), 2)
  assert.equal(await lire('visualViewport.scale'), 1)
  assert.ok(await lire('distance()') > apres)
  console.log('OK : zoom du plateau, interface fixe et deux appuis sur +.')
} finally {
  chrome.kill()
  await fermeture
  await rm(profil, { recursive: true, force: true, maxRetries: 3 })
}
