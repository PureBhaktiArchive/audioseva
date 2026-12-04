import { expect, test } from '@playwright/test';

const projectId = 'demo-audioseva-e2e';
const databaseNamespace = `${projectId}-default-rtdb`;

function makeCustomToken(uid, claims) {
  const encode = (value) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const issuedAt = Math.floor(Date.now() / 1000);

  return [
    encode({ alg: 'none', typ: 'JWT' }),
    encode({
      iss: projectId,
      sub: uid,
      aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit',
      iat: issuedAt,
      exp: issuedAt + 3600,
      uid,
      claims,
    }),
    '',
  ].join('.');
}

test('protected route redirects to sign-in and RTDB quotes load', async ({
  page,
}) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const seedResponse = await page.request.put(
    `http://127.0.0.1:9000/quotes.json?ns=${databaseNamespace}`,
    {
      headers: { Authorization: 'Bearer owner' },
      data: { e2e: { text: 'RTDB modular API is connected' } },
    }
  );
  expect(seedResponse.ok()).toBe(true);

  await page.goto('/te/tasks');

  await expect(page).toHaveURL(/\/login/);
  await expect(
    page.getByText('Sign in to Audio Seva', { exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Continue with Google' })
  ).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('quotes')))
    .toBe(JSON.stringify(['RTDB modular API is connected']));
  expect(pageErrors).toEqual([]);
});

test('sign in with an emulated Google account reaches the home page', async ({
  page,
}) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/login');

  const popupPromise = page.waitForEvent('popup');
  await page.getByRole('button', { name: 'Continue with Google' }).click();
  const popup = await popupPromise;

  await popup.waitForURL(/127\.0\.0\.1:9099/);
  await popup.getByText('Add new account', { exact: true }).click();
  await popup.getByLabel('Email').fill('e2e@example.test');
  await popup.locator('input').nth(1).fill('E2E Tester');
  await popup.getByRole('button', { name: 'Sign in with Google.com' }).click();

  await expect(
    page.getByRole('heading', { name: 'Welcome to Audio Seva' })
  ).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('donation receipt form writes the submitted receipt to RTDB', async ({
  page,
}) => {
  await page.goto('/form/donation/cash/e2e-token');

  await expect(
    page.getByRole('heading', { name: 'Donation Receipt Form' })
  ).toBeVisible();
  await page.getByLabel('Amount').fill('42');
  await page.getByLabel('Name').fill('E2E Donor');
  await page.getByLabel('Email Address').fill('donor@example.test');
  await page.getByLabel('Collected By').fill('E2E Tester');
  await page.getByRole('button', { name: 'Submit' }).click();

  await expect(page.getByText('Submission successful')).toBeVisible();

  const response = await page.request.get(
    `http://127.0.0.1:9000/donations/cash.json?ns=${databaseNamespace}`,
    { headers: { Authorization: 'Bearer owner' } }
  );
  expect(response.ok()).toBe(true);
  const receipts = await response.json();
  const [receipt] = Object.values(receipts);
  expect(receipt).toMatchObject({
    token: 'e2e-token',
    donor: {
      name: 'E2E Donor',
      emailAddress: 'donor@example.test',
    },
    sum: {
      amount: '42',
      currency: 'INR',
    },
  });
});

test('SQR form loads its allotment and submits a report to RTDB', async ({
  page,
}) => {
  const fileName = 'DIGI01-001-1';
  const token = 'sqr-e2e-token';
  const seedResponse = await page.request.put(
    `http://127.0.0.1:9000/SQR.json?ns=${databaseNamespace}`,
    {
      headers: { Authorization: 'Bearer owner' },
      data: {
        allotments: {
          [fileName]: { status: 'WIP', token },
        },
        submissions: {
          completed: {
            [fileName]: {
              [token]: {
                created: 1,
                changed: 1,
                completed: 1,
                comments: 'Existing report',
                soundQualityRating: 'Good',
              },
            },
          },
        },
      },
    }
  );
  expect(seedResponse.ok()).toBe(true);

  await page.goto(`/form/sound-quality-report/${fileName}/${token}`);

  await expect(
    page.getByRole('heading', {
      name: `Sound Quality Report for ${fileName}`,
    })
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible();
  await page.getByRole('button', { name: 'Submit' }).click();

  await expect(
    page.getByText('Thank you! We have received your submission.')
  ).toBeVisible();

  const response = await page.request.get(
    `http://127.0.0.1:9000/SQR/submissions/completed/${fileName}/${token}.json?ns=${databaseNamespace}`,
    { headers: { Authorization: 'Bearer owner' } }
  );
  expect(response.ok()).toBe(true);
  const submission = await response.json();
  expect(submission).toMatchObject({
    comments: 'Existing report',
    soundQualityRating: 'Good',
  });
  expect(submission.changed).toEqual(expect.any(Number));
});

test('TE checker can load tasks from RTDB', async ({ page }) => {
  const taskId = 'E2E-001-1';
  const seedResponse = await page.request.put(
    `http://127.0.0.1:9000/TE/tasks.json?ns=${databaseNamespace}`,
    {
      headers: { Authorization: 'Bearer owner' },
      data: {
        [taskId]: {
          status: 'Given',
          timestampGiven: 1,
          assignee: {
            emailAddress: 'te-editor@example.test',
            name: 'E2E Editor',
          },
          versions: {},
        },
      },
    }
  );
  expect(seedResponse.ok()).toBe(true);

  await page.goto('/login');
  await page.evaluate(
    async (customToken) => {
      const { signInWithE2eToken } =
        await import('/tests/e2e/firebase-auth-helper.js');
      await signInWithE2eToken(customToken);
    },
    makeCustomToken('e2e-te-checker', { roles: { TE: { checker: true } } })
  );
  await page.goto('/te/tasks');

  await expect(
    page.getByRole('heading', { name: 'Track Editing Tasks' })
  ).toBeVisible();
  await expect(page.getByText(taskId, { exact: true })).toBeVisible();
  await expect(page.getByText('E2E Editor', { exact: true })).toBeVisible();
});

test('TE checker uploads a valid task file to Storage', async ({ page }) => {
  const taskId = 'E2E-001-1';
  const seedResponse = await page.request.put(
    `http://127.0.0.1:9000/TE/tasks/${taskId}.json?ns=${databaseNamespace}`,
    {
      headers: { Authorization: 'Bearer owner' },
      data: {
        status: 'Given',
        assignee: {
          emailAddress: 'te-editor@example.test',
          name: 'E2E Editor',
        },
        versions: {},
      },
    }
  );
  expect(seedResponse.ok()).toBe(true);

  await page.goto('/login');
  await page.evaluate(
    async (customToken) => {
      const { signInWithE2eToken } =
        await import('/tests/e2e/firebase-auth-helper.js');
      await signInWithE2eToken(customToken);
    },
    makeCustomToken('e2e-te-checker', { roles: { TE: { checker: true } } })
  );
  await page.goto('/te/upload');

  await expect(
    page.getByRole('heading', { name: 'Track Editing Upload' })
  ).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: `${taskId}.flac`,
    mimeType: 'audio/flac',
    buffer: Buffer.from('local emulator audio fixture'),
  });

  await expect(page.getByText(`${taskId}.flac`, { exact: true })).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Clear completed' })
  ).toBeVisible({ timeout: 15_000 });
});
