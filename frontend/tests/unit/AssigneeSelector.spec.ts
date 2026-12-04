import AssigneeSelector from '@/components/AssigneeSelector.vue';
import vuetifyOptions from '@/vuetifyOptions';
import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';

describe('AssigneeSelector', () => {
  it('should show message slot', () => {
    const wrapper = mount(AssigneeSelector, {
      global: {
        plugins: [createVuetify(vuetifyOptions)],
      },
      props: {
        messages: ['placeholder'],
      },
      slots: {
        message: "<div id='message-slot' />",
      },
    });

    expect(wrapper.find('#message-slot').exists()).toBe(true);
  });
});
