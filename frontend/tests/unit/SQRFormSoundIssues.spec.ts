import SoundIssues from '@/components/SQRForm/SoundIssues.vue';
import UnwantedParts from '@/components/SQRForm/UnwantedParts.vue';
import vuetifyOptions from '@/vuetifyOptions';
import { mount } from '@vue/test-utils';
import { createVuetify } from 'vuetify';

const mountWithVuetify = (component: any, props: any) =>
  mount(component, {
    props,
    global: {
      plugins: [createVuetify(vuetifyOptions)],
      mocks: {
        $icons: new Proxy({}, { get: (_target, key) => String(key) }),
      },
    },
  });

const currentForm = (path: string) => ({
  [path]: {
    0: { id: 'a', beginning: '', ending: '', description: '' },
  },
});

describe('SQR sound issue fields', () => {
  it('passes a callable updateForm to sound issue fields', async () => {
    const updateForm = vi.fn();
    const wrapper = mountWithVuetify(SoundIssues, {
      updateForm,
      form: currentForm('soundIssues'),
      disabled: false,
    });

    const textField = wrapper.findComponent({ name: 'TextField' });
    expect(typeof textField.props('updateForm')).toBe('function');

    textField.vm.handleInput('00:10');
    expect(updateForm).toHaveBeenCalledWith('soundIssues.0.beginning', '00:10');
  });

  it('passes a callable updateForm to unwanted part fields', async () => {
    const updateForm = vi.fn();
    const wrapper = mountWithVuetify(UnwantedParts, {
      updateForm,
      form: currentForm('unwantedParts'),
      disabled: false,
    });

    const textField = wrapper.findComponent({ name: 'TextField' });
    expect(typeof textField.props('updateForm')).toBe('function');

    textField.vm.handleInput('00:10');
    expect(updateForm).toHaveBeenCalledWith(
      'unwantedParts.0.beginning',
      '00:10'
    );
  });

  it('does not remove a field when the report is finalized', async () => {
    const removeField = vi.fn();
    const wrapper = mountWithVuetify(UnwantedParts, {
      updateForm: vi.fn(),
      removeField,
      form: currentForm('unwantedParts'),
      disabled: true,
    });

    const deleteIcon = wrapper
      .findComponent({ name: 'DeleteButton' })
      .find('.v-icon');
    expect(deleteIcon.classes()).toContain('v-icon--disabled');
    expect(deleteIcon.classes()).not.toContain('text-error');
    const addButton = wrapper.find('.v-btn');
    expect(addButton.classes()).toContain('v-btn--disabled');
    expect(addButton.classes()).not.toContain('bg-success');

    await wrapper.findComponent({ name: 'DeleteButton' }).trigger('click');

    expect(removeField).not.toHaveBeenCalled();
  });
});
