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

  async function setupApiMocks(page: Page) {
    await page.route('**/auth/v1/token?grant_type=password', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token:
            'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoiYXV0aGVudGljYXRlZCIsInN1YiI6InRlc3QtdXNlci1pZC0xMjMiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoyNzkzMDQ4NDAwfQ.Signature',
          expires_in: 3600,
          refresh_token: 'fake-refresh-token',
          token_type: 'bearer',
          user: { id: TEST_USER.id, aud: 'authenticated', role: 'authenticated' },
        }),
      })
    })

    await page.route('**/auth/v1/user', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: TEST_USER.id }),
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
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ id: TEST_USER.id, rol: 'trabajador' }]),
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

    // 1. Login
    await page.goto('/')

    const heading = page.getByRole('heading', { name: /Entra a tu jornada/i })
    await expect(heading).toBeVisible({ timeout: 10000 })

    const emailInput = page.getByTestId('emailInput')
    const passwordInput = page.getByTestId('passwordInput')
    const submitButton = page.getByRole('button', { name: /^Entrar/i })

    await expect(emailInput).toBeVisible()
    await expect(passwordInput).toBeVisible()

    await emailInput.fill(TEST_USER.email)
    await passwordInput.fill(TEST_USER.password)

    await expect(submitButton).toBeEnabled()
    await submitButton.click()

    await expect(page.getByRole('heading', { name: /Registro de Producci/i })).toBeVisible({ timeout: 10000 })

    // 2. Preparar IndexedDB para que el dashboard cargue sin depender de red
    await seedIndexedDB(page)

    await page.reload()
    await expect(page.getByRole('heading', { name: /Registro de Producci/i })).toBeVisible()

    const prendaSelect = page.locator('select#prendaSelect')
    const operacionSelect = page.locator('select#operacionSelect')
    await expect(prendaSelect).toBeVisible()
    await prendaSelect.selectOption('1')
    await expect(operacionSelect).toBeEnabled()

    // 3. Offline - registrar bulto
    await context.setOffline(true)

    const colorSelect = page.locator('select#colorSelect')
    const cantidadInput = page.locator('input#cantidadInput')
    const registrarButton = page.getByRole('button', { name: /Registrar Bulto/i })

    await operacionSelect.selectOption('1')
    await colorSelect.selectOption('1')
    await cantidadInput.fill('50')
    await registrarButton.click()

    await expect(page.getByText(/Bulto guardado localmente/i)).toBeVisible()

    // 4. Historial - badge offline
    await page.getByRole('link', { name: /Mi Historial/i }).click()
    await expect(page.getByText('Costura Recta')).toBeVisible()

    const offlineBadge = page.locator('span[title="Pendiente de enviar al servidor"]')
    await expect(offlineBadge).toBeVisible()

    // 5. Reconexion - sync
    await context.setOffline(false)
    await page.evaluate(() => window.dispatchEvent(new Event('online')))

    const syncedBadge = page.locator('span[title="Guardado en el servidor"]')
    await expect(syncedBadge).toBeVisible({ timeout: 15000 })
  })
})
