import { subjects } from '@/abilities';
import { checkAuth, redirectSections } from '@/router';
import { mockClaims } from './helpers';

describe('redirectSections', () => {
  test.each`
    claims                           | fullPath | expectedPath
    ${{ TE: { editor: true } }}      | ${'/te'} | ${'/te/my'}
    ${{ TE: { coordinator: true } }} | ${'/te'} | ${'/te/tasks'}
  `(
    'redirects to the first child route allowed by claims $claims',
    async ({ claims, expectedPath, fullPath }) => {
      await mockClaims(claims);

      expect(
        redirectSections({
          fullPath,
          meta: { activator: true },
        })
      ).toBe(expectedPath);
    }
  );

  it('does not redirect a child route of an activator', () => {
    expect(
      redirectSections({
        fullPath: '/te/tasks',
        meta: { activator: true },
        matched: [{ meta: { activator: true } }, { meta: { menuItem: true } }],
      })
    ).toBe(true);
  });
});

describe('checkAuth', () => {
  let handleClaims: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await handleClaims?.();
    handleClaims = undefined;
  });

  it('redirects to login when the user has no required ability', async () => {
    await mockClaims();
    const to = {
      fullPath: '/te/tasks',
      matched: [
        {},
        {
          meta: {
            auth: { ability: { action: 'view', subject: subjects.TE.task } },
          },
        },
      ],
    };

    expect(await checkAuth(to)).toEqual({
      path: '/login',
      query: { redirect: to.fullPath },
    });
  });

  it('redirects signed-in users away from guest-only routes', async () => {
    handleClaims = await mockClaims({ SQR: { coordinator: true } });
    const to = {
      matched: [{ meta: { auth: { guestOnly: true } } }],
    };

    expect(await checkAuth(to)).toBe('/');
  });

  it('redirects to login when auth is required', async () => {
    await mockClaims();
    const to = {
      fullPath: '/sqr',
      matched: [{ meta: { auth: { requireAuth: true } } }],
    };

    expect(await checkAuth(to)).toEqual({
      path: '/login',
      query: { redirect: to.fullPath },
    });
  });

  it('allows routes without auth metadata', async () => {
    expect(await checkAuth({ matched: [{ meta: {} }] })).toBe(true);
  });

  it('allows routes when the user has the required ability', async () => {
    handleClaims = await mockClaims({ TE: { editor: true } });
    const to = {
      matched: [
        {
          meta: {
            auth: {
              ability: { action: 'view', subject: subjects.TE.myTasks },
            },
          },
        },
      ],
    };

    expect(await checkAuth(to)).toBe(true);
  });

  it('redirects to home when the user has insufficient claims', async () => {
    handleClaims = await mockClaims({ SQR: { checker: true } });
    const to = {
      matched: [
        {
          meta: {
            auth: {
              ability: { action: 'view', subject: subjects.TE.task },
            },
          },
        },
      ],
    };

    expect(await checkAuth(to)).toBe('/');
  });
});
