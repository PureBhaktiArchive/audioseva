/*!
 * sri sri guru gauranga jayatah
 */

import _ = require('lodash');
import { getDatabase } from 'firebase-admin/database';

export const untangleJalebi = async () => {
  const data = (
    await getDatabase().ref('/schema/data/2019-10-18-sqr-jalebi').once('value')
  ).val();

  const updates = _.chain(data)
    .flatMap((task, taskId) =>
      _.map(task, (value, key) => [`${taskId}/${key}`, value])
    )
    .fromPairs()
    .value();
  await getDatabase().ref('/SQR/allotments').update(updates);
};
