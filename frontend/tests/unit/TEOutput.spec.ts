import Output from '@/components/TE/Output.vue';
import vuetifyOptions from '@/vuetifyOptions';
import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';

describe('TE Output', () => {
  it('computes the version number through the mixin method', () => {
    const wrapper = mount(Output, {
      global: {
        plugins: [createVuetify(vuetifyOptions)],
        mocks: { $icons: { upload: 'fas fa-upload' } },
      },
      props: {
        item: { '.key': 'E2E-002-1', versions: { v1: { timestamp: 1 } } },
        value: 'output',
      },
    });

    expect((wrapper.vm as any).versionNumber).toEqual(1);
    expect(wrapper.text()).toContain('Version 1');
  });
});
