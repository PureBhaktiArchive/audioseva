import DataTable from '@/components/DataTable.vue';
import vuetifyOptions from '@/vuetifyOptions';
import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';

describe('DataTable', () => {
  it('renders current Vuetify headers and custom item slots', () => {
    const wrapper = mount(DataTable, {
      global: {
        plugins: [createVuetify(vuetifyOptions)],
      },
      props: {
        headers: [
          { text: 'Task ID', value: '.key' },
          { text: 'Name', value: 'name' },
        ],
        items: [{ '.key': 'TE001', name: 'Audio Seva' }],
        tableRowStyle: () => ({}),
      },
      slots: {
        '.key': ({ item }: any) => item['.key'],
      },
    });

    expect(wrapper.text()).toContain('Task ID');
    expect(wrapper.text()).toContain('Name');
    expect(wrapper.text()).toContain('TE001');
    expect(wrapper.text()).toContain('Audio Seva');
  });
});
