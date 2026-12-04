import type { Ability } from '@casl/ability';
import type { subjects } from '@/abilities';

declare module 'vue' {
  interface HttpResponse<T = any> {
    body: T;
    data: T;
  }

  interface ComponentCustomProperties {
    $ability: Ability;
    $can: Ability['can'];
    $http: {
      get: (
        url: string,
        options?: { params?: Record<string, unknown> }
      ) => Promise<HttpResponse>;
      post: (url: string, body: unknown) => Promise<HttpResponse>;
      jsonp: (url: string) => Promise<HttpResponse>;
    };
    $icons: Record<string, any>;
    $rtdbBind: (property: string, reference: unknown) => Promise<unknown>;
    $subjects: typeof subjects;
    pageTitle: string;
  }
}

export {};
