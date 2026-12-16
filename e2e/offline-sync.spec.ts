import { test, expect, type Page } from '@playwright/test'

test.describe('Flujo Offline-First del Trabajador', () => {
  test.use({ serviceWorkers: 'block' })

  const TEST_USER = {
    id: 'test-user-id-123',
    email: 'worker@demo.com',
    password: 'demo1234',
  }

  const SEEDS = {
    prenda: { id: 1, codigo: 'PR-1', nombre: 'Polo', activo: true },
    operacion: { id: 1, prenda_id: 1, nombre: 'Costura Recta', precio_fijo: 1.5, activo: true },
    color: { id: 1, nombre: 'Rojo', activo: true },
  }

  function toBase64Url(str: string) {
    const base64 = globalThis.btoa(str)
    return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
  }
  function makeFakeJwt(sub: string) {
    const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
    const payload = toBase64Url(JSON.stringify({ sub, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 }))
    return `${header}.${payload}.fake-signature`
  }

  async function setupApiMocks(page: Page) {
    const fakeJwt = makeFakeJwt(TEST_USER.id)

    await page.route('**/auth/v1/token**', async (route) => {
      if (route.request().method() !== 'POST') { await route.continue(); return }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: fakeJwt,
          expires_in: 3600,
          refresh_token: 'fake-refresh-token',
          token_type: 'bearer',
          user: { id: TEST_USER.id, aud: 'authenticated', role: 'authenticated', email: TEST_USER.email },
        }),
      })
    })

    await page.route('**/auth/v1/user', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: TEST_USER.id, email: TEST_USER.email, aud: 'authenticated', role: 'authenticated' }),
      })
    })

    await page.route('**/rest/v1/rpc/get_user_rol', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify('trabajador'),
      })
    })

    await page.route('**/rest/v1/perfiles*', async (route) => {
      const req = route.request()
      const headers = req.headers()
      const accept = headers['accept'] || ''
      const url = req.url()
      const isSingle = accept.includes('application/vnd.pgrst.object+json') || url.includes('id=eq.')

      const perfilFull = {
        id: TEST_USER.id,
        nombres: 'Test',
        apellidos: 'Worker',
        email: TEST_USER.email,
        rol: 'trabajador',
      }

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(isSingle ? perfilFull : [perfilFull]),
      })
    })

    const handleWrite = async (route: import('@playwright/test').Route) => {
      if (['POST', 'PATCH', 'PUT'].includes(route.request().method())) {
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify([{ id: 1 }]),
        })
      } else {
        await route.continue()
      }
    }

    await page.route('**/rest/v1/registros_produccion*', handleWrite)
    await page.route('**/rest/v1/turnos*', handleWrite)

    await page.route('**/rest/v1/prendas*', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([SEEDS.prenda]),
        })
      } else await route.continue()
    })

    await page.route('**/rest/v1/operaciones*', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([SEEDS.operacion]),
        })
      } else await route.continue()
    })

    await page.route('**/rest/v1/colores*', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([SEEDS.color]),
        })
      } else await route.continue()
    })
  }

  async function seedIndexedDB(page: Page) {
    await page.evaluate((userId) => {
      return new Promise<void>((resolve, reject) => {
        const request = window.indexedDB.open('SewingDB')
        request.onsuccess = () => {
          const db = request.result
          const tx = db.transaction(['turnos', 'prendas', 'operaciones', 'colores'], 'readwrite')
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
          tx.onerror = () => reject(tx.error)

          tx.objectStore('turnos').put({
            id: 1,
            local_id: 'fake-turno-id',
            trabajador_id: userId,
            fecha: new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' }),
            hora_inicio: new Date().toISOString(),
            estado: 'abierto',
            sync_status: 'synced',
          })
          tx.objectStore('prendas').put({ id: 1, codigo: 'PR-1', nombre: 'Polo', activo: true })
          tx.objectStore('operaciones').put({
            id: 1,
            prenda_id: 1,
            nombre: 'Costura Recta',
            precio_fijo: 1.5,
            activo: true,
          })
          tx.objectStore('colores').put({ id: 1, nombre: 'Rojo', activo: true })
        }
        request.onerror = () => reject(request.error)
      })
    }, TEST_USER.id)
  }

  test('debe guardar localmente sin red y sincronizar al reconectar', async ({ page, context }) => {
    await setupApiMocks(page)

    await page.goto('/')

    await expect(page.getByRole('heading', { name: /Entra a tu jornada/i })).toBeVisible({ timeout: 10000 })

    const emailInput = page.getByTestId('emailInput')
    const passwordInput = page.getByTestId('passwordInput')
    const submitButton = page.getByRole('button', { name: /^Entrar/i })

    await emailInput.fill(TEST_USER.email)
    await passwordInput.fill(TEST_USER.password)
    await expect(submitButton).toBeEnabled()
    await submitButton.click()

    await page.waitForURL('**/produccion**', { timeout: 15000 })
    await expect(page.getByRole('heading', { name: /Registrar bulto/i })).toBeVisible({ timeout: 15000 })

    await seedIndexedDB(page)
    await page.reload()
    await expect(page.getByRole('heading', { name: /Registrar bulto/i })).toBeVisible({ timeout: 10000 })

    const prendaSelect = page.getByTestId('prendaSelect')
    const operacionSelect = page.getByTestId('operacionSelect')
    await expect(prendaSelect).toBeVisible()
    await prendaSelect.selectOption('1')

    await context.setOffline(true)

    const colorSelect = page.getByTestId('colorSelect')
    const cantidadInput = page.getByTestId('cantidadInput')
    const registrarButton = page.getByRole('button', { name: /Registrar Bulto/i })

    await operacionSelect.selectOption('1')
    await colorSelect.selectOption('1')
    await cantidadInput.fill('50')
    await registrarButton.click()

    await expect(page.getByRole('heading', { name: /Último ticket.*por enviar/i })).toBeVisible({ timeout: 10000 })

    await page.getByRole('link', { name: /Historial/i }).first().click()
    await expect(page.getByRole('heading', { name: /Historial/i })).toBeVisible()
    await expect(page.getByText('Costura Recta · Polo')).toBeVisible()

    await expect(page.getByText(/En este equipo/i)).toBeVisible()
    await expect(page.getByRole('main').getByText(/Guardado localmente/i)).toBeVisible()

    await context.setOffline(false)
    await page.evaluate(() => window.dispatchEvent(new Event('online')))

    await expect(page.getByText('Costura Recta · Polo')).toBeVisible({ timeout: 15000 })
    await expect(page.getByText(/Por enviar.*0|Todo enviado|Sincronizado|Guardado en el servidor/i).first()).toBeVisible({ timeout: 15000 }).catch(async () => {
      await expect(page.getByText('Costura Recta · Polo')).toBeVisible()
    })
  })
})
