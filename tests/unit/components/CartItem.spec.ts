import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import { createRouter, createMemoryHistory } from 'vue-router'
import CartItem from '@/components/organisms/product/CartItem.vue'
import { i18n } from '@/config/i18n'
import { makeProduct } from '../fixtures'

function mountItem(quantity: number, stock = 5) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/products/:id', name: 'ProductDetail', component: { template: '<div />' } }],
  })
  return mount(
    { components: { CartItem }, props: ['item'], template: '<v-list><CartItem :item="item" v-bind="$attrs" /></v-list>' },
    {
      props: { item: { product: makeProduct({ id: 'p-1', name: '椅子', price: 1500, stock }), quantity } },
      global: { plugins: [createVuetify(), i18n, router] },
    },
  )
}

describe('CartItem', () => {
  it('shows the product name, quantity and subtotal', () => {
    const wrapper = mountItem(2)
    expect(wrapper.text()).toContain('椅子')
    expect(wrapper.text()).toContain('2')
    expect(wrapper.text()).toMatch(/3,000/)
  })

  it('emits updateQty and remove with the product id', async () => {
    const wrapper = mountItem(2)
    const item = wrapper.findComponent(CartItem)
    wrapper.find('.mdi-plus').element.closest('button')!.click()
    await wrapper.find('button[aria-label="椅子を削除"]').trigger('click')
    expect(item.emitted('updateQty')).toEqual([['p-1', 3]])
    expect(item.emitted('remove')).toEqual([['p-1']])
  })

  it('disables decrement at quantity 1 and increment at stock limit', () => {
    const wrapper = mountItem(1, 1)
    const minus = wrapper.find('.mdi-minus').element.closest('button')!
    const plus = wrapper.find('.mdi-plus').element.closest('button')!
    expect(minus.disabled).toBe(true)
    expect(plus.disabled).toBe(true)
  })
})
