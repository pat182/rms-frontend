import { test, expect } from '@playwright/test';

const email = process.env.TEST_EMAIL;
const password = process.env.TEST_PASSWORD;

if (!email || !password) {
  throw new Error('Missing TEST_EMAIL or TEST_PASSWORD in environment variables.');
}

test.describe('Authentication', () => {
  //test
  test('successful login', async ({ page }) => {
    await page.goto('http://127.0.0.1:5173/login');

    await page.getByPlaceholder('Email Address').fill(email);
    await page.getByPlaceholder('Password').fill(password);

    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page).not.toHaveURL(/login/);

    await expect(
      page.getByRole('heading', { name: 'Dashboard' })
    ).toBeVisible();
  });

  test('invalid login', async ({ page }) => {
    await page.goto('http://127.0.0.1:5173/login');

    await page.getByPlaceholder('Email Address').fill('invalid@example.com');
    await page.getByPlaceholder('Password').fill('wrong-password');

    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page).toHaveURL(/login/);

    await expect(
      page.getByText('Invalid credentials')
    ).toBeVisible();
  });

});