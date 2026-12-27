import SQRField from '@/components/SQRForm/SQRField.vue';
import vuetifyOptions from '@/vuetifyOptions';
import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';

describe('SQR sound quality rating', () => {
  it('renders the rating titles as bold text instead of literal HTML', () => {
    const wrapper = mount(SQRField, {
      props: {
        form: { soundQualityRating: 'Good' },
        updateForm: vi.fn(),
      },
      global: {
        plugins: [createVuetify(vuetifyOptions)],
      },
    });

    expect(wrapper.text()).not.toContain('<b>');
    expect(wrapper.text()).not.toContain('</b>');
    expect(wrapper.findAll('.v-radio')).toHaveLength(5);
    expect(wrapper.findAll('strong')).toHaveLength(5);
    expect(wrapper.text()).toContain(
      'You can hear Srila Gurudeva clearly with very little or no disturbance'
    );
  });
});
