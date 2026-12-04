type HttpResponse<T = any> = {
  body: T;
  data: T;
};

async function parseResponse(response: Response): Promise<HttpResponse> {
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(data?.message || response.statusText);
  }

  return { body: data, data };
}

function appendParams(url: string, params?: Record<string, unknown>) {
  const result = new URL(url, window.location.origin);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (Array.isArray(value)) {
      value.forEach((item) => result.searchParams.append(key, String(item)));
    } else if (value !== undefined && value !== null) {
      result.searchParams.set(key, String(value));
    }
  }
  return result.toString();
}

export const httpPlugin = {
  install(app: any) {
    app.config.globalProperties.$http = {
      async get(url: string, options?: { params?: Record<string, unknown> }) {
        return parseResponse(await fetch(appendParams(url, options?.params)));
      },

      async post(url: string, body: unknown) {
        return parseResponse(
          await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          })
        );
      },

      jsonp(url: string): Promise<HttpResponse> {
        return new Promise((resolve, reject) => {
          const callbackName = `__audioSevaJsonp_${Date.now()}_${Math.random()
            .toString(36)
            .slice(2)}`;
          const script = document.createElement('script');
          const cleanup = () => {
            delete (window as any)[callbackName];
            script.remove();
          };

          (window as any)[callbackName] = (data: unknown) => {
            cleanup();
            resolve({ body: data, data });
          };
          script.onerror = () => {
            cleanup();
            reject(new Error('Unable to load JSONP response.'));
          };
          script.src = appendParams(url, { callback: callbackName });
          document.head.appendChild(script);
        });
      },
    };
  },
};
