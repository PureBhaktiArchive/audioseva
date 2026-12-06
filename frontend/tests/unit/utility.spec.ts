import { getPathAndKey, getProjectDomain, removeObjectKey } from '@/utility';

describe('utility', function () {
  test('getProjectDomain', () => {
    delete (global as any).window.location;
    (global as any).window = Object.create(window);
    (global as any).window.location = { hostname: 'app.dev.audioseva.com' };
    expect(getProjectDomain()).toEqual('dev.audioseva.com');
  });

  test('removeObjectKey', () => {
    const data = {
      nested: [{}, {}],
    };
    removeObjectKey(data, getPathAndKey('nested.0'));
    expect(data.nested).toEqual([{}]);
  });
});
