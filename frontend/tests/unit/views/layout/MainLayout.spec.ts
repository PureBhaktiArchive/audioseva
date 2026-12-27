import { router } from '@/router';
import MainLayout from '@/views/Layout/MainLayout.vue';
import vuetifyOptions from '@/vuetifyOptions';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import { createVuetify } from 'vuetify';
import { store } from '@/store';
import { mockClaims } from '../../helpers';

describe('MainLayout', () => {
  it.each([{ TE: { editor: true } }, { SQR: { coordinator: true } }])(
    'renders menu items allowed by the user claims',
    async (claims) => {
      const cleanup = await mockClaims(claims);
      const wrapper = mount(MainLayout, {
        global: {
          plugins: [store, router, createVuetify(vuetifyOptions)],
        },
      });

      await router.isReady();
      await nextTick();
      expect((wrapper.vm as any).menuItems).toMatchSnapshot();
      wrapper.unmount();
      await cleanup?.();
    }
  );
});
