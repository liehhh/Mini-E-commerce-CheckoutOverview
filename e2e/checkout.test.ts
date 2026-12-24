import { expect, test } from '@playwright/test';

test('places an order that is still there after a refresh', async ({
  page,
}) => {
  const total = page
    .getByRole('region', { name: 'Summary' })
    .getByRole('definition')
    .last();

  await page.goto('/');
  await page.getByRole('button', { name: 'Add to cart: Ceramic Mug' }).click();
  await page.getByRole('link', { name: 'Cart' }).click();
  await expect(total).toHaveText('$19.00');

  // Three mugs at $14.00, plus $5.00 shipping.
  await page.getByLabel('Quantity of Ceramic Mug').selectOption('3');
  await expect(total).toHaveText('$47.00');

  await page.getByRole('button', { name: 'Checkout' }).click();
  await page.getByLabel('Name').fill('Test Customer');
  await page.getByLabel('Email').fill('customer@example.com');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page).toHaveURL(/\/orders\/[0-9a-f-]{36}$/);

  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Order placed' }),
  ).toBeVisible();
  await expect(page.getByText('3 × $14.00')).toBeVisible();
  await expect(total).toHaveText('$47.00');
});
