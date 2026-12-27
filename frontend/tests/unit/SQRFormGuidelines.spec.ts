import Guidelines from '@/components/SQRForm/Guidelines.vue';
import vuetifyOptions from '@/vuetifyOptions';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { createVuetify } from 'vuetify';

describe('SQRFormGuidelines', () => {
  it('should render the slotted guidelines when expanded', async () => {
    const wrapper = mount(Guidelines, {
      global: {
        plugins: [createVuetify(vuetifyOptions)],
      },
      slots: { default: 'Guidelines text here' },
    });

    expect(wrapper.find('.v-expansion-panels').classes()).toContain(
      'v-expansion-panels--flat'
    );
    expect(
      wrapper.find('.v-expansion-panel-title .d-inline-flex .v-icon').exists()
    ).toBe(true);

    await wrapper.find('button').trigger('click');
    await nextTick();

    expect(wrapper.text()).toContain('Guidelines text here');
  });
});
