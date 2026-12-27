import _ from 'lodash';

export const getProjectDomain = () => {
  return (
    import.meta.env.VUE_APP_PROJECT_DOMAIN ||
    window.location.hostname.split('.').slice(1).join('.')
  );
};

const taskIdPattern = '^\\w+-\\d+-\\d+';

const taskIdFormat = new RegExp(taskIdPattern);

export const getTaskId = (fileName: string) => {
  const match = fileName.match(taskIdFormat);
  return match ? match[0] : null;
};

export const initialAllotment = () => ({
  assignee: null,
  files: [],
  comment: null,
});

export const initialAllotmentFilter = (): {
  languages: string[];
  list: null;
} => ({
  languages: [] as string[],
  list: null,
});

const getObject = (obj: any, path: string, defaultValue: any = {}) => {
  if (path) {
    const item = _.get(obj, path);
    if (!item) {
      // recursively make nested object reactive for state updates
      updateObject(obj, { ...getPathAndKey(path), value: defaultValue });
    }
  }
  return path ? _.get(obj, path) : obj;
};

export const getPathAndKey = (field: string) => {
  let key: any;
  let path: any;
  if (field.includes('.')) {
    const paths = field.split('.');
    key = paths.pop();
    path = paths.join('.');
  } else {
    path = '';
    key = field;
  }
  return { path, key };
};

export const updateObject = (
  obj: any,
  { path = '', key, value }: { path: string; key: any; value: any }
) => {
  let defaultValue: any = {};
  if (!isNaN(key)) {
    defaultValue = [];
  }
  const target = getObject(obj, path, defaultValue);
  target[key] = value;
  return value;
};

export const removeObjectKey = (
  obj: any,
  { path = '', key }: { path: string; key: any }
) => {
  const target = getObject(obj, path);
  if (Array.isArray(target) && Number.isInteger(Number(key))) {
    return target.splice(Number(key), 1)[0];
  }
  return delete target[key];
};
