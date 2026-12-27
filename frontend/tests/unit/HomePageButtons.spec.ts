import HomePageButtons from '@/components/HomePageButtons.vue';
import { store } from '@/store';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { mockClaims } from './helpers';

describe('HomePageButtons', () => {
  it.each([{ TE: { editor: true } }, { TE: { coordinator: true } }])(
    'renders buttons allowed by the user claims',
    async (claims) => {
      const cleanup = await mockClaims(claims);
      const wrapper = mount(HomePageButtons, {
        global: {
          plugins: [store],
          stubs: {
            'v-btn': true,
          },
        },
      });

      await nextTick();
      expect((wrapper.vm as any).routeButtons).toMatchSnapshot();
      wrapper.unmount();
      await cleanup?.();
    }
  );
});
