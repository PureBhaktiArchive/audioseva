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

async function getComputedColor(page, className, property = 'backgroundColor') {
  return page.evaluate(
    ({ className, property }) => {
      const probe = document.createElement('div');
      probe.className = className;
      document.body.appendChild(probe);
      const color = getComputedStyle(probe)[property];
      probe.remove();
      return color;
    },
    { className, property }
  );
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

  await expect(page.getByLabel('Amount')).toHaveValue('');
  await expect(page.getByLabel('Name')).toHaveValue('');
  await expect(page.getByLabel('Email Address')).toHaveValue('');
  await expect(page.getByText('Required', { exact: true })).toHaveCount(0);
  await expect(page.getByText('Required email', { exact: true })).toHaveCount(
    0
  );
  await expect(page.getByText('Numbers only', { exact: true })).toHaveCount(0);
  await expect(page.locator('.v-input--error, .v-field--error')).toHaveCount(0);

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

  // Regression check: the report uses the full page width and the description
  // spans the whole issue card instead of being squeezed next to the inputs.
  const soundIssueCard = page
    .locator('.v-card')
    .filter({ hasText: 'Sound issue #1' });
  const [mainBox, cardBox, beginningBox, descriptionBox] = await Promise.all([
    page.locator('.v-main > .v-container').boundingBox(),
    soundIssueCard.boundingBox(),
    soundIssueCard.getByLabel('Beginning', { exact: true }).boundingBox(),
    soundIssueCard.getByLabel('Description', { exact: true }).boundingBox(),
  ]);
  expect(mainBox).not.toBeNull();
  expect(cardBox).not.toBeNull();
  expect(beginningBox).not.toBeNull();
  expect(descriptionBox).not.toBeNull();
  if (!mainBox || !cardBox || !beginningBox || !descriptionBox) {
    throw new Error('SQR layout elements are missing');
  }

  expect(cardBox.width).toBeGreaterThan(mainBox.width * 0.9);
  expect(descriptionBox.width).toBeGreaterThan(cardBox.width * 0.8);
  expect(descriptionBox.y).toBeGreaterThanOrEqual(
    beginningBox.y + beginningBox.height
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

test('TE coordinator sees consistent task history layout', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  const taskId = 'E2E-003-1';
  const seedResponse = await page.request.put(
    `http://127.0.0.1:9000/TE/tasks/${taskId}.json?ns=${databaseNamespace}`,
    {
      headers: { Authorization: 'Bearer owner' },
      data: {
        status: 'WIP',
        timestampGiven: 1585742400000,
        assignee: {
          name: 'E2E Editor With A Very Long Display Name',
          emailAddress: 'track-editor-with-a-long-email-address@example.test',
        },
        versions: {
          v1: {
            uploadPath: 'e2e-editor/1/task.flac',
            timestamp: 1585746000000,
            author: { name: 'E2E Editor' },
            resolution: {
              isApproved: false,
              feedback: 'Please fix the beginning.',
              author: { name: 'E2E Checker' },
              timestamp: 1585749600000,
            },
          },
          v2: {
            uploadPath: 'e2e-editor/2/task.flac',
            timestamp: 1585753200000,
            author: { name: 'E2E Editor' },
            resolution: {
              isApproved: true,
              author: { name: 'E2E Checker' },
              timestamp: 1585756800000,
            },
          },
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
    makeCustomToken('e2e-te-coordinator', {
      roles: { TE: { coordinator: true } },
    })
  );

  await page.goto(`/te/tasks/${taskId}`);
  await expect(
    page.getByRole('heading', { name: `Track Editing Task ${taskId}` })
  ).toBeVisible();

  const primaryColor = await getComputedColor(page, 'bg-primary');
  const greenColor = await getComputedColor(page, 'bg-green');
  const redColor = await getComputedColor(page, 'bg-red');
  const whiteColor = await getComputedColor(page, 'text-white', 'color');

  const dots = page.locator('.v-timeline-divider__inner-dot');
  await expect(dots).toHaveCount(5);
  const dotInfo = await dots.evaluateAll((elements) =>
    elements.map((element) => {
      const icon = element.querySelector('.v-icon');
      const rect = element.getBoundingClientRect();
      return {
        background: getComputedStyle(element).backgroundColor,
        iconClass: icon?.className ?? '',
        iconColor: icon ? getComputedStyle(icon).color : null,
        iconWidth: icon ? icon.getBoundingClientRect().width : 0,
        rect: { left: rect.left, right: rect.right, width: rect.width },
      };
    })
  );
  expect(dotInfo.map(({ background }) => background)).toEqual([
    primaryColor,
    primaryColor,
    redColor,
    primaryColor,
    greenColor,
  ]);
  const expectedIconClasses = [
    'fa-paper-plane',
    'fa-upload',
    'fa-undo',
    'fa-upload',
    'fa-check',
  ];
  dotInfo.forEach((dot, index) => {
    expect(dot.iconClass).toContain(expectedIconClasses[index]);
    expect(dot.iconColor).toBe(whiteColor);
    expect(dot.iconWidth).toBeGreaterThan(0);
  });

  const timelineBox = await page.locator('.v-timeline').boundingBox();
  const containerBox = await page
    .locator('.v-main .v-container')
    .first()
    .boundingBox();
  const viewportWidth = page.viewportSize().width;
  for (const { rect } of dotInfo) {
    expect(rect.width).toBeGreaterThan(0);
    expect(rect.left).toBeGreaterThanOrEqual(0);
    expect(rect.left).toBeGreaterThanOrEqual(timelineBox.x - 1);
    expect(rect.left).toBeGreaterThanOrEqual(containerBox.x - 1);
    expect(rect.right).toBeLessThanOrEqual(viewportWidth);
  }

  const timelineGap = await page
    .locator('.v-timeline')
    .evaluate((element) => getComputedStyle(element).rowGap);
  expect(parseFloat(timelineGap)).toBeLessThanOrEqual(12);
  const firstItemPadding = await page
    .locator('.v-timeline-item')
    .first()
    .locator('.v-timeline-item__body')
    .evaluate((element) => getComputedStyle(element).paddingBlockStart);
  expect(firstItemPadding).toBe('0px');
  const lastLineDisplay = await page
    .locator('.v-timeline-item')
    .last()
    .locator('.v-timeline-divider__after')
    .evaluate((element) => getComputedStyle(element).display);
  expect(lastLineDisplay).toBe('none');

  const historyRows = page.locator('.history-row');
  await expect(historyRows).toHaveCount(5);
  const rowWidths = await historyRows.evaluateAll((elements) =>
    elements.map((element) => element.getBoundingClientRect().width)
  );
  expect(Math.max(...rowWidths) - Math.min(...rowWidths)).toBeLessThanOrEqual(
    1
  );

  const historyDates = page.locator('.history-date');
  await expect(historyDates).toHaveCount(5);
  const dateInfo = await historyDates.evaluateAll((elements) =>
    elements.map((element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      const range = document.createRange();
      const lineTops = new Set();
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (!node.textContent.trim()) continue;
        range.selectNodeContents(node);
        for (const lineRect of range.getClientRects()) {
          if (lineRect.width > 0 && lineRect.height > 0) {
            lineTops.add(Math.round(lineRect.top));
          }
        }
      }
      return {
        text: element.textContent.trim(),
        whiteSpace: style.whiteSpace,
        textAlign: style.textAlign,
        right: rect.right,
        lineCount: lineTops.size,
      };
    })
  );
  for (const date of dateInfo) {
    expect(date.whiteSpace).toBe('nowrap');
    expect(date.text).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(date.lineCount).toBe(1);
    expect(date.textAlign).toBe('right');
  }
  const dateRights = dateInfo.map(({ right }) => right);
  expect(Math.max(...dateRights) - Math.min(...dateRights)).toBeLessThanOrEqual(
    1
  );

  const cancelButton = page.locator('.v-btn').filter({ hasText: 'Cancel' });
  await expect(cancelButton).toHaveCount(1);
  await expect(cancelButton).toBeVisible();
  const uploadButton = page.locator('.v-btn').filter({ hasText: 'Upload' });
  await expect(uploadButton).toHaveCount(1);
  expect(
    await cancelButton.evaluate((el) => getComputedStyle(el).textTransform)
  ).toBe('uppercase');
  expect(
    await uploadButton.evaluate((el) => getComputedStyle(el).textTransform)
  ).toBe('uppercase');

  const statusHeadingBox = await page.locator('.status-row h3').boundingBox();
  const statusChipBox = await page.locator('.status-row .v-chip').boundingBox();
  const headingCenter = statusHeadingBox.y + statusHeadingBox.height / 2;
  const chipCenter = statusChipBox.y + statusChipBox.height / 2;
  expect(Math.abs(headingCenter - chipCenter)).toBeLessThanOrEqual(1.5);

  const appTitleLink = page.getByRole('link', { name: 'Audio Seva' });
  await expect(appTitleLink).toBeVisible();
  const appTitleInfo = await appTitleLink.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      textDecorationLine: style.textDecorationLine,
      color: style.color,
      parentColor: getComputedStyle(element.parentElement).color,
    };
  });
  expect(appTitleInfo.textDecorationLine).toBe('none');
  expect(appTitleInfo.color).toBe(appTitleInfo.parentColor);

  const crumbLinks = page.locator('.v-breadcrumbs-item--link');
  await expect(crumbLinks.first()).toBeVisible();
  const crumbLinkColors = await crumbLinks.evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).color)
  );
  expect(crumbLinkColors.length).toBeGreaterThan(0);
  for (const color of crumbLinkColors) {
    expect(color).toBe(primaryColor);
  }
  const disabledCrumbs = page.locator('.v-breadcrumbs-item--disabled');
  await expect(disabledCrumbs).toHaveCount(1);
  const disabledCrumbInfo = await disabledCrumbs.evaluate((element) => {
    const style = getComputedStyle(element);
    return { color: style.color, opacity: style.opacity };
  });
  expect(disabledCrumbInfo.color).not.toBe(primaryColor);
  expect(parseFloat(disabledCrumbInfo.opacity)).toBeLessThan(1);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(historyDates.first()).toBeVisible();
  const mobileLayout = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    dates: [...document.querySelectorAll('.history-date')].map((element) => {
      const style = getComputedStyle(element);
      const range = document.createRange();
      const lineTops = new Set();
      const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        if (!node.textContent.trim()) continue;
        range.selectNodeContents(node);
        for (const lineRect of range.getClientRects()) {
          if (lineRect.width > 0 && lineRect.height > 0) {
            lineTops.add(Math.round(lineRect.top));
          }
        }
      }
      return {
        whiteSpace: style.whiteSpace,
        lineCount: lineTops.size,
      };
    }),
  }));
  expect(mobileLayout.scrollWidth).toBeLessThanOrEqual(mobileLayout.innerWidth);
  for (const date of mobileLayout.dates) {
    expect(date.whiteSpace).toBe('nowrap');
    expect(date.lineCount).toBe(1);
  }

  expect(pageErrors).toEqual([]);
});

test('TE allotment has full navigation labels and readable status chips', async ({
  page,
}) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.route('**/User-getAssignees', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        result: [
          {
            id: 'editor@example.test',
            emailAddress: 'editor@example.test',
            name: 'E2E Editor',
            languages: ['English'],
          },
        ],
      }),
    })
  );

  await page.goto('/login');
  await page.evaluate(
    async (customToken) => {
      const { signInWithE2eToken } =
        await import('/tests/e2e/firebase-auth-helper.js');
      await signInWithE2eToken(customToken);
    },
    makeCustomToken('e2e-allotment-coordinator', {
      roles: { TE: { coordinator: true }, SQR: { coordinator: true } },
    })
  );

  await page.goto('/te/allot');
  await expect(
    page.getByRole('heading', { name: 'Track Editing Allotment' })
  ).toBeVisible();

  const groupTitles = page.locator(
    '.v-navigation-drawer .v-list-group__header .v-list-item-title'
  );
  await expect(
    groupTitles.filter({ hasText: 'Sound Quality Reporting' })
  ).toBeVisible();
  const groupTitleInfo = await groupTitles.evaluateAll((elements) =>
    elements.map((element) => ({
      text: element.textContent.trim(),
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }))
  );
  expect(groupTitleInfo.map(({ text }) => text)).toContain(
    'Sound Quality Reporting'
  );
  for (const info of groupTitleInfo) {
    expect(info.scrollWidth).toBeLessThanOrEqual(info.clientWidth);
  }

  const logoutButton = page
    .locator('.v-navigation-drawer .v-list-item')
    .first()
    .locator('button');
  await expect(logoutButton).toBeVisible();
  expect(
    await logoutButton.evaluate(
      (element) => getComputedStyle(element).backgroundColor
    )
  ).toBe('rgba(0, 0, 0, 0)');

  await page.getByRole('combobox', { name: 'Select an assignee' }).click();
  await page.getByText('E2E Editor', { exact: true }).last().click();

  const chips = page.locator('.v-autocomplete .v-chip');
  await expect(chips).toHaveCount(2);
  const chipInfo = await chips.evaluateAll((elements) =>
    elements.map((element) => ({
      text: element.textContent.replace(/\s+/g, ' ').trim(),
      className: element.className,
      background: getComputedStyle(element).backgroundColor,
      color: getComputedStyle(element).color,
    }))
  );
  const givenChip = chipInfo.find(({ text }) => text.startsWith('Given'));
  const wipChip = chipInfo.find(({ text }) => text.startsWith('WIP'));
  expect(givenChip.background).toBe('rgb(217, 233, 255)');
  expect(wipChip.background).toBe('rgb(245, 245, 220)');
  for (const chip of [givenChip, wipChip]) {
    expect(chip.className).toContain('v-chip--variant-flat');
    const [r, g, b] = chip.color.match(/\d+/g).slice(0, 3).map(Number);
    expect((r + g + b) / 3).toBeLessThan(128);
  }

  expect(pageErrors).toEqual([]);
});

test('SQR allotment shows language hint and compact aligned file rows', async ({
  page,
}) => {
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));

  await page.route('**/User-getAssignees', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        result: [
          {
            id: 'assignee@example.test',
            emailAddress: 'assignee@example.test',
            name: 'E2E Assignee',
            languages: ['English'],
          },
        ],
      }),
    })
  );
  await page.route('**/SQR-getLists', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ result: ['DIGIXX', 'DIGI03'] }),
    })
  );
  await page.route('**/SQR-getSpareFiles', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        result: [
          {
            name: 'DIGIXX-4006',
            date: '4006',
            language: 'Bengali',
            notes: '',
          },
          {
            name: 'DIGIXX-4008',
            date: '4008',
            language: 'Bengali',
            notes: '',
          },
        ],
      }),
    })
  );

  await page.goto('/login');
  await page.evaluate(
    async (customToken) => {
      const { signInWithE2eToken } =
        await import('/tests/e2e/firebase-auth-helper.js');
      await signInWithE2eToken(customToken);
    },
    makeCustomToken('e2e-sqr-allotment', {
      roles: { SQR: { coordinator: true } },
    })
  );

  await page.goto('/sqr/allot');
  await expect(
    page.getByRole('heading', { name: 'SQR Allotment' })
  ).toBeVisible();

  await page.getByRole('combobox', { name: 'Select an assignee' }).click();
  await page.getByText('E2E Assignee', { exact: true }).last().click();
  await expect(
    page.getByText('Languages: English', { exact: true })
  ).toBeVisible();

  await page.getByRole('button', { name: 'DIGIXX', exact: true }).click();
  const fileRows = page.locator('.v-checkbox code');
  await expect(fileRows).toHaveCount(2);
  await expect(page.getByText('DIGIXX-4006', { exact: true })).toBeVisible();

  const codeInfo = await fileRows.first().evaluate((element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return {
      background: style.backgroundColor,
      paddingLeft: style.paddingLeft,
      borderRadius: style.borderRadius,
      rect: { top: rect.top, bottom: rect.bottom, right: rect.right },
    };
  });
  expect(codeInfo.background).toBe('rgba(0, 0, 0, 0.05)');
  expect(codeInfo.paddingLeft).toBe('5px');
  expect(parseFloat(codeInfo.borderRadius)).toBeGreaterThan(0);

  const summaryInfo = await fileRows
    .first()
    .locator('xpath=ancestor::div[contains(@class,"v-col")]/span')
    .evaluate((element) => {
      const rect = element.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, left: rect.left };
    });
  expect(summaryInfo.left).toBeGreaterThan(codeInfo.rect.right);
  const codeCenter = (codeInfo.rect.top + codeInfo.rect.bottom) / 2;
  const summaryCenter = (summaryInfo.top + summaryInfo.bottom) / 2;
  expect(Math.abs(codeCenter - summaryCenter)).toBeLessThanOrEqual(2);

  const rowHeight = await page
    .locator('.v-checkbox')
    .first()
    .evaluate((element) => element.getBoundingClientRect().height);
  expect(rowHeight).toBeLessThanOrEqual(48);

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
