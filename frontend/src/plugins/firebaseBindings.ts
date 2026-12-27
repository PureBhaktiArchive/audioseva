import {
  onValue,
  type DataSnapshot,
  type Query,
  type Unsubscribe,
} from 'firebase/database';

type FirebaseSubscription = Unsubscribe;

function normalizeSnapshot(snapshot: any, list: boolean) {
  const value = snapshot.val();

  if (list) {
    if (value == null) return [];
    if (Array.isArray(value)) return value;

    return Object.entries(value).map(([key, item]) => ({
      '.key': key,
      ...(item && typeof item === 'object' ? item : { '.value': item }),
    }));
  }

  if (value && typeof value === 'object') {
    return {
      ...value,
      '.key': snapshot.key,
    };
  }

  // Mimic vuefire v2 behavior: wrap primitives and missing values so that
  // consumers can tell "no data at the location" apart from an empty object
  // by checking the '.value' key.
  return {
    '.value': value,
    '.key': snapshot.key,
  };
}

export const firebaseBindings = {
  install(app: any) {
    app.mixin({
      beforeCreate(this: any) {
        this.__firebaseSubscriptions = new Map<string, FirebaseSubscription>();
      },
      beforeUnmount(this: any) {
        for (const unsubscribe of this.__firebaseSubscriptions.values()) {
          unsubscribe();
        }
        this.__firebaseSubscriptions.clear();
      },
    });

    app.config.globalProperties.$rtdbBind = function (
      this: any,
      property: string,
      reference: Query
    ) {
      const previous = this.__firebaseSubscriptions.get(property);
      if (previous) previous();

      return new Promise((resolve, reject) => {
        let isFirstSnapshot = true;
        const unsubscribe = onValue(
          reference,
          (snapshot: DataSnapshot) => {
            const value = normalizeSnapshot(
              snapshot,
              Array.isArray(this[property])
            );
            this[property] = value;

            if (isFirstSnapshot) {
              isFirstSnapshot = false;
              resolve(value);
            }
          },
          (error) => {
            if (isFirstSnapshot) reject(error);
          }
        );
        this.__firebaseSubscriptions.set(property, unsubscribe);
      });
    };
  },
};
