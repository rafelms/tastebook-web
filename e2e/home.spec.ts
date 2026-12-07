import { expect, test } from '@playwright/test'

test('home page shows the product name', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Tastebook' })).toBeVisible()
  await expect(page).toHaveTitle('Tastebook')
})

test('unknown path shows not found and links back home', async ({ page }) => {
  await page.goto('/nao-existe')
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
  await page.getByRole('link', { name: 'Voltar para o início' }).click()
  await expect(page).toHaveURL('/')
})
