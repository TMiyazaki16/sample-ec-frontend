import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useCartStore } from '@/stores/cart'
import { makeProduct } from '../fixtures'

const STORAGE_KEY = 'sample_ec_cart'

function readStorage() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
}

describe('cart store', () => {
  describe('addItem', () => {
    it('adds a new product with the given quantity', () => {
      const store = useCartStore()
      store.addItem(makeProduct(), 2)
      expect(store.items).toHaveLength(1)
      expect(store.items[0].quantity).toBe(2)
      expect(store.isEmpty).toBe(false)
    })

    it('defaults quantity to 1', () => {
      const store = useCartStore()
      store.addItem(makeProduct())
      expect(store.items[0].quantity).toBe(1)
    })

    it('merges quantity when the same product is added again', () => {
      const store = useCartStore()
      const product = makeProduct()
      store.addItem(product, 1)
      store.addItem(product, 3)
      expect(store.items).toHaveLength(1)
      expect(store.items[0].quantity).toBe(4)
    })
  })

  describe('updateQuantity', () => {
    it('changes the quantity of an existing item', () => {
      const store = useCartStore()
      store.addItem(makeProduct({ id: 'a' }), 1)
      store.updateQuantity('a', 5)
      expect(store.items[0].quantity).toBe(5)
    })

    it('accepts a quantity exactly equal to stock', () => {
      const store = useCartStore()
      store.addItem(makeProduct({ id: 'a', stock: 5 }), 1)
      store.updateQuantity('a', 5)
      expect(store.items[0].quantity).toBe(5)
    })

    it('rejects a quantity above stock and keeps the current quantity', () => {
      const store = useCartStore()
      store.addItem(makeProduct({ id: 'a', stock: 5 }), 2)
      store.updateQuantity('a', 6)
      expect(store.items[0].quantity).toBe(2)
    })

    it('ignores unknown product ids', () => {
      const store = useCartStore()
      store.addItem(makeProduct({ id: 'a' }), 1)
      store.updateQuantity('missing', 5)
      expect(store.items).toEqual([expect.objectContaining({ quantity: 1 })])
    })
  })

  describe('removeItem / clearCart', () => {
    it('removes only the specified product', () => {
      const store = useCartStore()
      store.addItem(makeProduct({ id: 'a' }))
      store.addItem(makeProduct({ id: 'b' }))
      store.removeItem('a')
      expect(store.items.map(i => i.product.id)).toEqual(['b'])
    })

    it('clearCart empties the cart', () => {
      const store = useCartStore()
      store.addItem(makeProduct({ id: 'a' }))
      store.clearCart()
      expect(store.items).toEqual([])
      expect(store.isEmpty).toBe(true)
    })
  })

  describe('totals', () => {
    it('computes totalItems and totalPrice across items', () => {
      const store = useCartStore()
      store.addItem(makeProduct({ id: 'a', price: 1000 }), 2)
      store.addItem(makeProduct({ id: 'b', price: 250 }), 3)
      expect(store.totalItems).toBe(5)
      expect(store.totalPrice).toBe(2750)
    })

    it('is zero for an empty cart', () => {
      const store = useCartStore()
      expect(store.totalItems).toBe(0)
      expect(store.totalPrice).toBe(0)
      expect(store.isEmpty).toBe(true)
    })

    it('reacts to quantity changes and removals', () => {
      const store = useCartStore()
      store.addItem(makeProduct({ id: 'a', price: 1000 }), 1)
      store.updateQuantity('a', 3)
      expect(store.totalPrice).toBe(3000)
      store.removeItem('a')
      expect(store.totalPrice).toBe(0)
    })
  })

  describe('localStorage persistence', () => {
    it('saves items after add, quantity change and removal', async () => {
      const store = useCartStore()
      store.addItem(makeProduct({ id: 'a' }), 1)
      await nextTick()
      expect(readStorage()).toEqual([expect.objectContaining({ quantity: 1 })])

      // ネストした quantity の変更も保存される（deep watch）
      store.updateQuantity('a', 4)
      await nextTick()
      expect(readStorage()[0].quantity).toBe(4)

      store.removeItem('a')
      await nextTick()
      expect(readStorage()).toEqual([])
    })

    it('restores items in a new store instance', async () => {
      const first = useCartStore()
      first.addItem(makeProduct({ id: 'a', price: 500 }), 2)
      await nextTick()

      // 新しい Pinia = リロード相当
      setActivePinia(createPinia())
      const restored = useCartStore()
      expect(restored.items).toHaveLength(1)
      expect(restored.items[0].product.id).toBe('a')
      expect(restored.totalPrice).toBe(1000)
    })

    it('falls back to an empty cart on invalid JSON', () => {
      localStorage.setItem(STORAGE_KEY, '{not json')
      expect(useCartStore().items).toEqual([])
    })

    it('falls back to an empty cart when the stored value is not an array', () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ product: makeProduct(), quantity: 1 }))
      expect(useCartStore().items).toEqual([])
    })

    it('drops malformed entries and keeps valid ones', () => {
      const valid = { product: makeProduct({ id: 'ok' }), quantity: 2 }
      const { price: _omit, ...noPrice } = makeProduct({ id: 'no-price' })
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([
          valid,
          { product: noPrice, quantity: 1 },
          { product: makeProduct({ id: 'zero' }), quantity: 0 },
          { product: { ...makeProduct({ id: 'bad-cur' }), currency: 'EUR' }, quantity: 1 },
          'garbage',
          null,
        ]),
      )
      const store = useCartStore()
      expect(store.items.map(i => i.product.id)).toEqual(['ok'])
    })
  })
})
