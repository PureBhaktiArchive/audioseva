import Home from '@/views/Home.vue';
import vuetifyOptions from '@/vuetifyOptions';
import { store } from '@/store';
import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';

describe('Home.vue', () => {
  it('should render', () => {
    const wrapper = mount(Home, {
      global: {
        plugins: [store, createVuetify(vuetifyOptions)],
      },
    });
    expect(wrapper.text()).toContain('Welcome to Audio Seva');
  });
});
