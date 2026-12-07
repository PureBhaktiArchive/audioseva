import { firebaseBindings } from '@/plugins/firebaseBindings';
import { mount } from '@vue/test-utils';
import { onValue, type DataSnapshot, type Query } from 'firebase/database';
import { defineComponent } from 'vue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('firebase/database', () => ({
  onValue: vi.fn(),
}));

const mockedOnValue = vi.mocked(onValue);

function createSnapshot(value: unknown, key: string | null = null) {
  return {
    key,
    val: () => value,
  } as DataSnapshot;
}

function mountBindingTarget(initialValue: unknown = []) {
  return mount(
    defineComponent({
      data: () => ({ value: initialValue }),
      template: '<div />',
    }),
    {
      global: {
        plugins: [firebaseBindings],
      },
    }
  );
}

describe('firebaseBindings', () => {
  beforeEach(() => {
    mockedOnValue.mockReset();
  });

  it('normalizes list snapshots and adds Firebase keys', async () => {
    mockedOnValue.mockImplementationOnce(((...args: any[]) => {
      args[1](
        createSnapshot({ first: { text: 'one' }, second: 'two', third: null })
      );
      return vi.fn();
    }) as typeof onValue);

    const wrapper = mountBindingTarget();
    const value = await (wrapper.vm as any).$rtdbBind('value', {} as Query);

    expect(value).toEqual([
      { '.key': 'first', text: 'one' },
      { '.key': 'second', '.value': 'two' },
      { '.key': 'third', '.value': null },
    ]);
    expect((wrapper.vm as any).value).toEqual(value);
    wrapper.unmount();
  });

  it('wraps missing and primitive values like vuefire did', async () => {
    const bindObjectWith = async (
      snapshotValue: unknown,
      key: string | null
    ) => {
      mockedOnValue.mockImplementationOnce(((...args: any[]) => {
        args[1](createSnapshot(snapshotValue, key));
        return vi.fn();
      }) as typeof onValue);

      const wrapper = mountBindingTarget(null);
      const value = await (wrapper.vm as any).$rtdbBind('value', {} as Query);
      wrapper.unmount();
      return value;
    };

    expect(await bindObjectWith(null, 'token')).toEqual({
      '.value': null,
      '.key': 'token',
    });
    expect(await bindObjectWith('primitive', 'token')).toEqual({
      '.value': 'primitive',
      '.key': 'token',
    });
  });

  it('unsubscribes the previous reference when a property is rebound', async () => {
    const unsubscribePrevious = vi.fn();
    const unsubscribeCurrent = vi.fn();
    mockedOnValue
      .mockImplementationOnce((() => unsubscribePrevious) as typeof onValue)
      .mockImplementationOnce(((...args: any[]) => {
        args[1](createSnapshot({ text: 'updated' }, 'quote'));
        return unsubscribeCurrent;
      }) as typeof onValue);

    const wrapper = mountBindingTarget(null);
    const vm = wrapper.vm as any;
    const previous = vm.$rtdbBind('value', {} as Query);
    const current = vm.$rtdbBind('value', {} as Query);

    expect(unsubscribePrevious).toHaveBeenCalledOnce();
    await expect(current).resolves.toEqual({
      '.key': 'quote',
      text: 'updated',
    });
    expect(previous).toBeInstanceOf(Promise);
    wrapper.unmount();
    expect(unsubscribeCurrent).toHaveBeenCalledOnce();
  });

  it('rejects if the first snapshot is denied', async () => {
    const permissionError = new Error('permission denied');
    mockedOnValue.mockImplementationOnce(((...args: any[]) => {
      args[2](permissionError);
      return vi.fn();
    }) as typeof onValue);

    const wrapper = mountBindingTarget(null);
    await expect(
      (wrapper.vm as any).$rtdbBind('value', {} as Query)
    ).rejects.toBe(permissionError);
    wrapper.unmount();
  });
});
