import { expect, test } from '@playwright/test'

test('home page shows the greeting and the feed', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('Tastebook')
  await expect(page.getByRole('heading', { level: 1, name: 'O que vamos provar hoje?' })).toBeVisible()
  await expect(page.getByRole('article').first()).toBeVisible()
})

test('main navigation opens the ranking', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Ranking' }).click()
  await expect(page).toHaveURL('/ranking')
  await expect(page.getByRole('heading', { level: 1, name: 'Ranking' })).toBeVisible()
})

test('unknown path shows not found and links back home', async ({ page }) => {
  await page.goto('/nao-existe')
  await expect(page.getByRole('heading', { name: 'Página não encontrada' })).toBeVisible()
  await page.getByRole('link', { name: 'Voltar para o início' }).click()
  await expect(page).toHaveURL('/')
})
