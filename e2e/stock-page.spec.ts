import { test, expect } from '@playwright/test';

test.describe('Stock Detail Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/stock/AAPL');
  });

  test('shows AAPL in NavBar breadcrumb', async ({ page }) => {
    await expect(page.getByText('AAPL').first()).toBeVisible({ timeout: 10_000 });
  });

  test('shows all four tabs', async ({ page }) => {
    await expect(page.getByRole('button', { name: 'Overview' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Research' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'News' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Financials' })).toBeVisible();
  });

  test('clicking Research tab shows Earnings Surprises', async ({ page }) => {
    await page.getByRole('button', { name: 'Research' }).click();
    await expect(page.getByText(/earnings surprises/i)).toBeVisible({ timeout: 10_000 });
  });

  test('clicking News tab shows news content', async ({ page }) => {
    await page.getByRole('button', { name: 'News' }).click();
    // News feed section should appear
    await expect(page.locator('[class*="divide-y"]').first()).toBeVisible({ timeout: 10_000 });
  });

  test('Dashboard breadcrumb navigates back', async ({ page }) => {
    await page.getByText('Dashboard').click();
    await expect(page).toHaveURL('/');
  });
});
