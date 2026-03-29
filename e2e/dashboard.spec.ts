import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('page loads and shows NavBar', async ({ page }) => {
    await expect(page.getByText('Market Monitor')).toBeVisible();
    await expect(page.getByText('Dashboard')).toBeVisible();
  });

  test('ticker bar renders a group label', async ({ page }) => {
    // One of the three group labels must appear
    const label = page.locator('text=/INDICES|RATES|SECTORS/');
    await expect(label.first()).toBeVisible({ timeout: 10_000 });
  });

  test('sector table renders at least one sector row', async ({ page }) => {
    await expect(page.getByText('Technology').or(page.getByText('Energy'))).toBeVisible({ timeout: 10_000 });
  });

  test('search bar is visible and accepts input', async ({ page }) => {
    const search = page.getByPlaceholder(/search/i);
    await expect(search).toBeVisible();
    await search.fill('AAPL');
    await expect(search).toHaveValue('AAPL');
  });
});
