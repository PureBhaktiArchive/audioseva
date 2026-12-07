import type { Ability } from '@casl/ability';
import type { subjects } from '@/abilities';

declare module 'vue' {
  interface ComponentCustomProperties {
    $ability: Ability;
    $can: Ability['can'];
    $icons: Record<string, any>;
    $rtdbBind: (property: string, reference: unknown) => Promise<unknown>;
    $subjects: typeof subjects;
    pageTitle: string;
  }
}

export {};
