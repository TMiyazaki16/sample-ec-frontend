import { test, expect, type Page } from '@playwright/test'

// 期待値は MSW フィクスチャ（src/mocks/fixtures）の値に依存する
const USER = { email: 'test@example.com', password: 'password123' }
const CHAIR = { name: 'オフィスチェア プレミアム', price: 45000 }
const STAND = { name: 'ノートPC スタンド アルミ製', price: 8500 }

async function login(page: Page) {
  await page.goto('/login')
  await page.getByLabel('メールアドレス').fill(USER.email)
  await page.getByLabel('パスワード', { exact: true }).fill(USER.password)
  await page.getByRole('button', { name: 'ログイン' }).click()
  // 初回はルートの遅延ロード（Vite の変換）が走るため長めに待つ
  await expect(page).toHaveURL('/', { timeout: 30_000 })
}

async function addToCart(page: Page, productName: string) {
  await page
    .locator('.v-card')
    .filter({ hasText: productName })
    .getByRole('button', { name: 'カートに追加' })
    .click()
  await expect(page.getByText(`「${productName}」をカートに追加しました`)).toBeVisible()
}

// ヘッダーのカートアイコン上のバッジ（Vuetify v-badge は role="status" を持つ）
function cartBadge(page: Page) {
  return page.getByRole('banner').locator('a[href="/cart"]').getByRole('status')
}

// 通貨記号（¥ / ￥）はロケール依存のため金額部分を完全一致で確認する
function yen(amount: number) {
  return new RegExp(`^[¥￥]${amount.toLocaleString('en-US')}$`)
}

test.beforeEach(async ({ page }) => {
  await login(page)
})

test('shows the product list from mock data', async ({ page }) => {
  await expect(page.getByRole('heading', { level: 1, name: '商品一覧' })).toBeVisible()
  await expect(page.getByText(CHAIR.name)).toBeVisible()
  await expect(page.getByText(STAND.name)).toBeVisible()
})

test('adding products updates the cart count and total', async ({ page }) => {
  await expect(cartBadge(page)).toBeHidden()

  await addToCart(page, CHAIR.name)
  await expect(cartBadge(page)).toHaveText('1')

  await addToCart(page, STAND.name)
  await addToCart(page, STAND.name)
  await expect(cartBadge(page)).toHaveText('3')

  await page.getByRole('banner').locator('a[href="/cart"]').click()
  // カート画面も遅延ロードのため、初回は Vite の変換を待つ
  await expect(page).toHaveURL('/cart', { timeout: 30_000 })
  await expect(page.getByText(CHAIR.name)).toBeVisible()
  await expect(page.getByText(STAND.name)).toBeVisible()
  await expect(page.getByText('3点')).toBeVisible()
  await expect(page.getByTestId('cart-total-price')).toHaveText(yen(CHAIR.price + STAND.price * 2))
})

test('cart contents survive a page reload (localStorage)', async ({ page }) => {
  await addToCart(page, CHAIR.name)
  await addToCart(page, CHAIR.name)
  await expect(cartBadge(page)).toHaveText('2')

  await page.goto('/cart')
  await expect(page.getByText(CHAIR.name)).toBeVisible()

  await page.reload()

  await expect(page).toHaveURL('/cart')
  await expect(page.getByText(CHAIR.name)).toBeVisible()
  await expect(page.getByText('2点')).toBeVisible()
  await expect(page.getByTestId('cart-total-price')).toHaveText(yen(CHAIR.price * 2))
  await expect(cartBadge(page)).toHaveText('2')

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sample_ec_cart') ?? '[]'))
  expect(stored).toEqual([expect.objectContaining({ quantity: 2 })])
})
