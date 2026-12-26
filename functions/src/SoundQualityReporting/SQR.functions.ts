/*!
 * sri sri guru gauranga jayatah
 */

import * as functions from 'firebase-functions/v1';
import { Person } from '../Person';
import { authorize } from '../auth';
import { SQRSubmission } from './SQRSubmission';
import { SQRWorkflow } from './SQRWorkflow';
import { SpareFile } from './SpareFile';
import { TasksRepository } from './TasksRepository';
import { coordinatorTimezone } from '../params';
import _ = require('lodash');

/**
 * SQR allotment processing
 */
export const processAllotment = functions
  .runWith({ maxInstances: 1, timeoutSeconds: 120 })
  .https.onCall(
    async (
      {
        assignee,
        files,
        comment,
      }: { assignee: Person; files: SpareFile[]; comment: string },
      context
    ) => {
      authorize(context, ['SQR.coordinator']);

      if (!assignee || !files || files.length === 0)
        throw new functions.https.HttpsError(
          'invalid-argument',
          'Assignee and Files are required.'
        );

      await SQRWorkflow.processAllotment(
        files.map(({ name }) => name),
        _.pick(assignee, 'emailAddress', 'name'),
        comment
      );
    }
  );

/**
 * SQR new submission processing
 */
export const processSubmission = functions
  .runWith({ maxInstances: 1, timeoutSeconds: 120 })
  .database.ref('/SQR/submissions/completed/{fileName}/{token}')
  .onWrite(async (change, { params: { fileName, token } }) => {
    // Ignoring deletions
    if (!change.after.exists()) return;

    await SQRWorkflow.processSubmission(
      fileName,
      token,
      change.after.val() as SQRSubmission,
      change.before.exists()
    );
  });

/**
 * Gets lists with spare files
 */
export const getLists = functions
  .runWith({ memory: '256MB', maxInstances: 1 })
  .https.onCall(async (data, context) => {
    authorize(context, ['SQR.coordinator']);

    const repository = new TasksRepository();
    return await repository.getLists();
  });

/**
 * Gets spare files for specified list and languages
 */
export const getSpareFiles = functions
  .runWith({ memory: '256MB', maxInstances: 1 })
  .https.onCall(async ({ list, language, languages, count }, context) => {
    authorize(context, ['SQR.coordinator']);
    return await SQRWorkflow.getSpareFiles(
      list as string,
      (languages as string[]) || [language as string],
      (count as number) || 150
    );
  });

export const cancelAllotment = functions.https.onCall(
  async ({ fileName, comments, token, reason }) => {
    await SQRWorkflow.cancelAllotment(
      fileName as string,
      token as string,
      comments as string,
      reason as string
    );
  }
);

export const syncAllotments = functions
  .runWith({ timeoutSeconds: 120, memory: '512MB' })
  .pubsub.schedule('every 1 hours from 05:00 to 00:00')
  // firebase-functions v1 typings accept only string
  .timeZone(coordinatorTimezone as unknown as string)
  .onRun(async () => {
    const repository = new TasksRepository();
    await repository.syncAllotments({ createTasksInDatabase: true });
  });
