import type { Product } from '@/types/product'

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p-1',
    name: 'テスト商品',
    description: '説明',
    price: 1000,
    currency: 'JPY',
    stock: 10,
    category: 'furniture',
    imageUrl: 'https://example.com/p.png',
    ...overrides,
  }
}
