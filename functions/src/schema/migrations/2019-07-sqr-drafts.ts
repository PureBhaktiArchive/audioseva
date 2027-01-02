/*!
 * sri sri guru gauranga jayatah
 */

import { getDatabase } from 'firebase-admin/database';
import _ = require('lodash');

export const moveSubmissions = async () => {
  const existingSubmissions = (
    await getDatabase().ref('/submissions/SQR').once('value')
  ).val();

  await Promise.all([
    getDatabase()
      .ref('/SQR/submissions/drafts')
      .set(
        _(existingSubmissions as object)
          .mapValues(_.partial(_.omitBy, _, 'completed'))
          .omitBy(_.isEmpty)
          .value()
      ),
    getDatabase()
      .ref('/SQR/submissions/final')
      .set(
        _(existingSubmissions)
          .mapValues(_.flow([_.values, _.partial(_.maxBy, _, 'completed')]))
          .omitBy(_.isEmpty)
          .value()
      ),
  ]);
};

export const moveAllotments = async () => {
  const existing = (
    await getDatabase().ref('/allotments/SQR').once('value')
  ).val();

  await getDatabase().ref('/SQR/allotments').set(existing);
};
