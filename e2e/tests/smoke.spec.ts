import { expect, test } from '@playwright/test';

function testMember() {
  const email = process.env['SMOKE_TEST_MEMBER_EMAIL'];
  const password = process.env['SMOKE_TEST_MEMBER_PASSWORD'];
  if (!email || !password) {
    throw new Error('SMOKE_TEST_MEMBER_EMAIL and SMOKE_TEST_MEMBER_PASSWORD must be set');
  }
  return { email, password };
}

test('a Member signs in through managed login and sees their e-mail in Settings', async ({
  page,
  baseURL,
}) => {
  const member = testMember();

  await page.goto('/');
  await page.waitForURL(/\.amazoncognito\.com\//);

  await page.getByRole('textbox', { name: /e-?mail|username/i }).fill(member.email);
  const password = page.getByLabel(/^password$/i);
  // Managed login may ask for the password on a second page.
  if (!(await password.isVisible())) {
    await page.getByRole('button', { name: /^next$/i }).click();
  }
  await password.fill(member.password);
  await page.getByRole('button', { name: /^(sign in|continue)$/i }).click();

  await page.waitForURL((url) => url.origin === new URL(baseURL!).origin);
  await page.getByRole('navigation').getByRole('link', { name: 'Settings' }).click();
  await expect(page.getByTestId('member-email')).toHaveText(member.email);
});

test('the API rejects a request without a token', async ({ request }) => {
  const response = await request.get('/api/me');

  expect(response.status()).toBe(401);
});

test('a deep link to a client-side route serves the app', async ({ request }) => {
  const response = await request.get('/recipes/42/cook');

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/html');
  expect(await response.text()).toContain('<app-root');
});
