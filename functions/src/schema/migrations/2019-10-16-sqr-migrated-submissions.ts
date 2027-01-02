/*!
 * sri sri guru gauranga jayatah
 */

import { getDatabase } from 'firebase-admin/database';
import _ = require('lodash');

export const copyCompletedSubmissionsToMigratedBranch = async () => {
  const existingSubmissions = (
    await getDatabase().ref('/submissions/SQR').once('value')
  ).val();

  await getDatabase()
    .ref('/SQR/submissions/migrated')
    .set(
      _(existingSubmissions as object)
        .mapValues(_.partial(_.pickBy, _, 'completed'))
        .omitBy(_.isEmpty)
        .value()
    );
};
