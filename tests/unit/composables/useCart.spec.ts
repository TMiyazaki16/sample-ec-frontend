import { describe, it, expect } from 'vitest'
import { useCart } from '@/composables/useCart'
import { useCartStore } from '@/stores/cart'
import { makeProduct } from '../fixtures'

// 加算・合計・永続化はストア側のテストでカバー済み。
// ここでは useCart 固有の責務（在庫バリデーション経由の追加、ストアとの同期）のみを確認する。
describe('useCart', () => {
  it('adds a product through stock validation and reflects store totals', () => {
    const cart = useCart()
    const result = cart.addToCart(makeProduct({ price: 1200, stock: 5 }), 2)

    expect(result).toEqual({ valid: true })
    expect(cart.totalItems.value).toBe(2)
    expect(cart.totalPrice.value).toBe(2400)
    expect(cart.isEmpty.value).toBe(false)
  })

  it('rejects out-of-stock products without touching the cart', () => {
    const cart = useCart()
    const result = cart.addToCart(makeProduct({ stock: 0 }))

    expect(result.valid).toBe(false)
    expect(result.message).toBe('この商品は在庫がありません')
    expect(cart.isEmpty.value).toBe(true)
  })

  it('rejects quantities above available stock', () => {
    const cart = useCart()
    const result = cart.addToCart(makeProduct({ stock: 3 }), 4)

    expect(result.valid).toBe(false)
    expect(result.message).toBe('在庫数（3個）を超えています')
    expect(cart.items.value).toEqual([])
  })

  it('exposes computed values that follow store changes made elsewhere', () => {
    const cart = useCart()
    const store = useCartStore()
    store.addItem(makeProduct({ id: 'x', price: 100 }), 1)

    expect(cart.items.value).toHaveLength(1)
    cart.updateQuantity('x', 3)
    expect(cart.totalPrice.value).toBe(300)
    cart.removeItem('x')
    expect(cart.isEmpty.value).toBe(true)
  })
})
