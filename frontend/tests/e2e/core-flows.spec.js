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
  const [receipt] = Object.values(receipts).filter(
    (item) => item.token === 'e2e-token'
  );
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

test('donation receipt form rejects an empty submission', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/form/donation/cash/e2e-empty-token');

  await page.getByRole('button', { name: 'Submit' }).click();

  // VForm.validate() is asynchronous: an empty form must not be saved.
  await expect(page.getByText('Submission successful')).toBeHidden();
  await expect(
    page.getByText('Required', { exact: true }).first()
  ).toBeVisible();

  const response = await page.request.get(
    `http://127.0.0.1:9000/donations/cash.json?ns=${databaseNamespace}`,
    { headers: { Authorization: 'Bearer owner' } }
  );
  expect(response.ok()).toBe(true);
  const receipts = await response.json();
  expect(
    Object.values(receipts ?? {}).filter(
      (item) => item.token === 'e2e-empty-token'
    )
  ).toEqual([]);

  expect(pageErrors).toEqual([]);
});

test('SQR form loads its allotment and submits a report to RTDB', async ({
  page,
}) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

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
                soundIssues: [
                  {
                    beginning: '00:10',
                    ending: '00:20',
                    type: 'Background noise',
                    description: 'Background hum',
                  },
                ],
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
  // Regression check: sound issue fields must propagate updateForm both when
  // a saved type is restored on mount and when Beginning is edited.
  await expect(
    page.getByRole('radio', { name: 'Background noise', exact: true })
  ).toBeChecked();
  await expect(page.getByLabel('Beginning', { exact: true })).toHaveValue(
    '00:10'
  );
  await page.getByLabel('Beginning', { exact: true }).fill('00:15');
  // The form state is updated through a debounced handler.
  await page.waitForTimeout(400);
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
    soundIssues: [
      {
        beginning: '00:15',
        ending: '00:20',
        type: 'Background noise',
        description: 'Background hum',
      },
    ],
  });
  expect(submission.changed).toEqual(expect.any(Number));
  expect(pageErrors).toEqual([]);
});

test('SQR form for a fresh allotment loads an empty form and validates input', async ({
  page,
}) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const fileName = 'DIGI01-002-1';
  const token = 'sqr-e2e-fresh-token';
  const seedResponse = await page.request.put(
    `http://127.0.0.1:9000/SQR/allotments/${fileName}.json?ns=${databaseNamespace}`,
    {
      headers: { Authorization: 'Bearer owner' },
      data: { status: 'WIP', token },
    }
  );
  expect(seedResponse.ok()).toBe(true);

  await page.goto(`/form/sound-quality-report/${fileName}/${token}`);

  await expect(
    page.getByRole('heading', {
      name: `Sound Quality Report for ${fileName}`,
    })
  ).toBeVisible();
  // Regression check: a missing saved submission must not break the form.
  await expect(page.getByText('Error loading form data.')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Submit' })).toBeVisible();

  // An incomplete report is not saved.
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(
    page.getByText('Some fields are not filled properly, see above.')
  ).toBeVisible();
  await expect(
    page.getByText('Thank you! We have received your submission.')
  ).toBeHidden();

  const emptySubmissionResponse = await page.request.get(
    `http://127.0.0.1:9000/SQR/submissions/completed/${fileName}/${token}.json?ns=${databaseNamespace}`,
    { headers: { Authorization: 'Bearer owner' } }
  );
  expect(emptySubmissionResponse.ok()).toBe(true);
  expect(await emptySubmissionResponse.json()).toBeNull();

  // Fill the required sound quality rating and submit the report.
  await page
    .getByText('You can hear Srila Gurudeva clearly', { exact: false })
    .click();
  // The form state is updated through a debounced handler.
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Submit' }).click();

  await expect(
    page.getByText('Thank you! We have received your submission.')
  ).toBeVisible();

  const submissionResponse = await page.request.get(
    `http://127.0.0.1:9000/SQR/submissions/completed/${fileName}/${token}.json?ns=${databaseNamespace}`,
    { headers: { Authorization: 'Bearer owner' } }
  );
  expect(submissionResponse.ok()).toBe(true);
  const submission = await submissionResponse.json();
  expect(submission).toMatchObject({ soundQualityRating: 'Good' });
  expect(submission.created).toEqual(expect.any(Number));

  expect(pageErrors).toEqual([]);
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

  // Navigation drawer section groups are expanded by default.
  await expect(page.getByRole('link', { name: 'Allot' })).toBeVisible();
});

test('TE checker resolves task versions and missing tasks are handled', async ({
  page,
}) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.goto('/login');
  await page.evaluate(
    async (customToken) => {
      const { signInWithE2eToken } =
        await import('/tests/e2e/firebase-auth-helper.js');
      await signInWithE2eToken(customToken);
    },
    makeCustomToken('e2e-te-checker', { roles: { TE: { checker: true } } })
  );

  // A task that does not exist shows a warning instead of crashing.
  await page.goto('/te/tasks/E2E-404-1');
  await expect(
    page.getByText('The task E2E-404-1 does not exist in the database.')
  ).toBeVisible();

  const taskId = 'E2E-002-1';
  const seedResponse = await page.request.put(
    `http://127.0.0.1:9000/TE/tasks/${taskId}.json?ns=${databaseNamespace}`,
    {
      headers: { Authorization: 'Bearer owner' },
      data: {
        status: 'WIP',
        assignee: {
          emailAddress: 'te-editor@example.test',
          name: 'E2E Editor',
        },
        versions: {
          v1: {
            uploadPath: 'e2e-editor/1/task.flac',
            timestamp: 1,
            author: { name: 'E2E Editor' },
          },
        },
      },
    }
  );
  expect(seedResponse.ok()).toBe(true);

  await page.goto(`/te/tasks/${taskId}`);
  await expect(
    page.getByRole('heading', { name: `Track Editing Task ${taskId}` })
  ).toBeVisible();

  const resolutionUrl = `http://127.0.0.1:9000/TE/tasks/${taskId}/versions/v1/resolution.json?ns=${databaseNamespace}`;

  // Disapproval without feedback is blocked and nothing is written.
  await page.getByRole('button', { name: 'Disapprove' }).first().click();
  await expect(page.getByRole('button', { name: 'Disapprove' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Disapprove' }).last().click();

  // Give a write a chance to land before checking that none happened.
  await page.waitForTimeout(500);
  const noResolutionResponse = await page.request.get(resolutionUrl, {
    headers: { Authorization: 'Bearer owner' },
  });
  expect(noResolutionResponse.ok()).toBe(true);
  expect(await noResolutionResponse.json()).toBeNull();

  // With feedback the disapproval is stored in the database.
  await page.getByLabel('Feed back').fill('Please fix the beginning.');
  await page.getByRole('button', { name: 'Disapprove' }).first().click();
  await expect(page.getByRole('button', { name: 'Disapprove' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Disapprove' }).last().click();

  await expect
    .poll(async () => {
      const response = await page.request.get(resolutionUrl, {
        headers: { Authorization: 'Bearer owner' },
      });
      return response.ok() ? await response.json() : null;
    })
    .toMatchObject({
      isApproved: false,
      feedback: 'Please fix the beginning.',
    });

  expect(pageErrors).toEqual([]);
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
