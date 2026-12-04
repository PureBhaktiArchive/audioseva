import CancelListItem from '@/components/SQRForm/CancelListItem.vue';
import vuetifyOptions from '@/vuetifyOptions';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick } from 'vue';
import { createVuetify } from 'vuetify';
import { VList } from 'vuetify/components';

const TestHost = defineComponent({
  props: {
    itemProps: {
      type: Object,
      required: true,
    },
  },
  setup(props) {
    return () =>
      h(VList, null, {
        default: () => h(CancelListItem, props.itemProps),
      });
  },
});

describe('SQRFormCancelListItem', () => {
  const getWrapper = (props: any = {}) =>
    mount(TestHost, {
      global: {
        plugins: [createVuetify(vuetifyOptions)],
      },
      props: {
        itemProps: {
          header: 'CLICK HERE if you are unable to play or download the audio',
          label: "I'm unable to play or download the audio",
          placeholder:
            'Please describe the problem here, we will allot you new lectures shortly',
          styles: {
            backgroundColor: '#fcf8e3',
            color: '#8a6d3b',
            border: 'solid .2rem #faebcc',
            whiteSpace: 'none',
            width: '100%',
          },
          selected: false,
          ...props,
        },
      },
    });

  const clickListItem = async (wrapper: any) => {
    await wrapper.find('.v-list-item').trigger('click');
    await nextTick();
  };

  it('should render', () => {
    const wrapper = getWrapper();
    expect(wrapper.findComponent(CancelListItem).exists()).toBe(true);
  });

  it('should emit click on list-group click', async () => {
    const wrapper = getWrapper();
    await clickListItem(wrapper);
    expect(wrapper.findComponent(CancelListItem).emitted().click).toBeTruthy();
  });

  it('should emit update:selected on checkbox selected', async () => {
    const wrapper = getWrapper();
    await clickListItem(wrapper);
    await wrapper.find("input[type='checkbox']").setValue(true);
    expect(
      wrapper.findComponent(CancelListItem).emitted()['update:selected']
    ).toBeTruthy();
  });

  it('should show cancel inputs when checkbox is selected', async () => {
    const wrapper = getWrapper();
    await clickListItem(wrapper);
    expect(
      wrapper.findComponent(CancelListItem).find('textarea').exists()
    ).toBe(false);
    expect(
      wrapper
        .findComponent(CancelListItem)
        .find('button[type="submit"]')
        .exists()
    ).toBe(false);
    await wrapper.setProps({
      itemProps: { ...wrapper.props('itemProps'), selected: true },
    });
    expect(
      wrapper.findComponent(CancelListItem).find('textarea').exists()
    ).toBe(true);
    expect(
      wrapper
        .findComponent(CancelListItem)
        .find('button[type="submit"]')
        .exists()
    ).toBe(true);
  });

  it('should emit update:modelValue on textarea input', async () => {
    const wrapper = getWrapper();
    await clickListItem(wrapper);
    await wrapper.setProps({
      itemProps: { ...wrapper.props('itemProps'), selected: true },
    });
    const component = wrapper.findComponent(CancelListItem);
    await component.find('textarea').setValue('new text');
    expect(component.emitted()['update:modelValue']?.[0]?.[0]).toEqual(
      'new text'
    );
  });
});
