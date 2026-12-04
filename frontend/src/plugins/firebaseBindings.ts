type RealtimeReference = {
  key: string | null;
  off(event: string, callback: (snapshot: any) => void): void;
  on(
    event: string,
    callback: (snapshot: any) => void,
    errorCallback?: (error: Error) => void
  ): void;
};

type FirebaseSubscription = {
  reference: RealtimeReference;
  callback: (snapshot: any) => void;
};

function normalizeSnapshot(snapshot: any, list: boolean) {
  const value = snapshot.val();

  if (list) {
    if (value == null) return [];
    if (Array.isArray(value)) return value;

    return Object.entries(value).map(([key, item]) => ({
      '.key': key,
      ...(item && typeof item === 'object' ? item : { value: item }),
    }));
  }

  if (value && typeof value === 'object') {
    return {
      ...value,
      '.key': snapshot.key,
    };
  }

  return value;
}

export const firebaseBindings = {
  install(app: any) {
    app.mixin({
      beforeCreate(this: any) {
        this.__firebaseSubscriptions = new Map<string, FirebaseSubscription>();
      },
      beforeUnmount(this: any) {
        for (const {
          reference,
          callback,
        } of this.__firebaseSubscriptions.values()) {
          reference.off('value', callback);
        }
        this.__firebaseSubscriptions.clear();
      },
    });

    app.config.globalProperties.$rtdbBind = function (
      this: any,
      property: string,
      reference: RealtimeReference
    ) {
      const previous = this.__firebaseSubscriptions.get(property);
      if (previous) {
        previous.reference.off('value', previous.callback);
      }

      return new Promise((resolve, reject) => {
        let isFirstSnapshot = true;
        const callback = (snapshot: any) => {
          const value = normalizeSnapshot(
            snapshot,
            Array.isArray(this[property])
          );
          this[property] = value;

          if (isFirstSnapshot) {
            isFirstSnapshot = false;
            resolve(value);
          }
        };
        const errorCallback = (error: Error) => {
          if (isFirstSnapshot) reject(error);
        };

        reference.on('value', callback, errorCallback);
        this.__firebaseSubscriptions.set(property, { reference, callback });
      });
    };
  },
};
