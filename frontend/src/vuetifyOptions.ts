import { aliases as fontAwesomeAliases, fa } from 'vuetify/iconsets/fa';

export const iconAliases = {
  ...fontAwesomeAliases,
  plus: 'fas fa-plus',
  listening: 'fas fa-headphones',
  track: 'fas fa-cut',
  sound: 'fas fa-music',
  download: 'fas fa-file-download',
  delete: 'fas fa-trash',
  event: 'fas fa-calendar',
  undo: 'fas fa-undo',
  upload: 'fas fa-upload',
  check: 'fas fa-check',
};

export default {
  defaults: {
    VChip: { variant: 'flat' },
  },
  icons: {
    defaultSet: 'fa',
    aliases: iconAliases,
    sets: {
      fa,
    },
  },
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        variables: {
          'disabled-opacity': 0.6,
        },
      },
    },
  },
} as any;
