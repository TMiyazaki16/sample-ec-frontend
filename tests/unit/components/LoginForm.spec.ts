import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import LoginForm from '@/components/organisms/authentication/LoginForm.vue'
import { i18n } from '@/config/i18n'

const EMAIL = 'test@example.com'

function mountForm() {
  return mount(LoginForm, {
    global: { plugins: [createVuetify(), i18n] },
  })
}

// vee-validate の検証は非同期なので、入力と送信のあとに Promise を流し切る
async function fillAndSubmit(wrapper: ReturnType<typeof mountForm>, password: string) {
  await wrapper.find('input[type="email"]').setValue(EMAIL)
  await wrapper.find('input[type="password"]').setValue(password)
  await wrapper.find('form').trigger('submit')
  await flushPromises()
}

describe('LoginForm', () => {
  it('blocks submit and shows the max-bytes message for a 73-byte password', async () => {
    const wrapper = mountForm()
    await fillAndSubmit(wrapper, 'あ'.repeat(24) + 'a')

    const expected = i18n.global.t('validation.passwordMaxBytes')
    expect(expected).toContain('72')
    await vi.waitFor(() => expect(wrapper.text()).toContain(expected))
    expect(wrapper.emitted('submit')).toBeUndefined()
  })

  it('emits submit once for an exactly 72-byte password', async () => {
    const wrapper = mountForm()
    const password = 'あ'.repeat(24)
    await fillAndSubmit(wrapper, password)

    await vi.waitFor(() => expect(wrapper.emitted('submit')).toHaveLength(1))
    expect(wrapper.emitted('submit')).toEqual([[{ email: EMAIL, password }]])
  })
})
