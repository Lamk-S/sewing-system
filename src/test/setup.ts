import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { vi, afterEach, beforeEach } from 'vitest'
import { cleanup } from '@testing-library/react'

Dexie.dependencies.indexedDB = globalThis.indexedDB
Dexie.dependencies.IDBKeyRange = globalThis.IDBKeyRange

const originalCrypto = globalThis.crypto
vi.stubGlobal('crypto', {
  ...(originalCrypto as object),
  randomUUID: () => 'test-uuid-' + Math.random().toString(36).substring(2, 9),
} as Crypto)

vi.mock('../shared/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
    },
    from: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: null, error: null }),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
  },
}))

beforeEach(() => {
  cleanup()
})

afterEach(async () => {
  cleanup()
  try {
    const { db } = await import('../shared/lib/db')
    db.close()
  } catch {
    // ignore
  }
  try {
    await Dexie.delete('SewingDB')
  } catch {
    // ignore
  }
})
