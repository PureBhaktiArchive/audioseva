/*!
 * sri sri guru gauranga jayatah
 */

import * as async from 'async';
import { spawn } from 'child_process';
import fs from 'fs';
import getAudioDurationInSeconds from 'get-audio-duration';
import { glob } from 'glob';
import _ from 'lodash';
import ora from 'ora';
import os from 'os';
import path from 'path';
import { Argv } from 'yargs';
import { DigitalRecordingRow } from '../../DigitalRecordingRow';
import { Spreadsheet } from '../../Spreadsheet';
import { groupBy } from '../../array';

const runProcess = (command: string, args: string[]) =>
  new Promise<string>((resolve, reject) => {
    const child = spawn(command, args);
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.setEncoding('utf8').on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) =>
      code === 0
        ? resolve(stdout)
        : reject(new Error(`${command} exited with code ${code}: ${stderr}`))
    );
  });

const getBitRate = async (filePath: string) => {
  const output = await runProcess('ffprobe', [
    '-v',
    'error',
    '-show_entries',
    'format=bit_rate',
    '-of',
    'json',
    filePath,
  ]);
  const { format } = JSON.parse(output) as { format: { bit_rate: string } };
  return Number(format.bit_rate);
};

export const desc =
  'Convert and rename local files according to the codes in the spreadsheet';

export const builder = (yargs: Argv<Arguments>): Argv<Arguments> =>
  yargs.options({
    sourcePath: {
      type: 'string',
      alias: 'p',
      describe: 'path of the source audio files folder',
      demandOption: true,
    },
    destinationPath: {
      type: 'string',
      alias: 'd',
      describe: 'path of the renamed audio files folder',
      demandOption: true,
    },
    spreadsheetId: {
      type: 'string',
      alias: 's',
      describe: 'Digital Recordings spreadsheet id',
      demandOption: true,
    },
  });

type Resolution = 'DERIVATIVE' | 'MISSING' | 'FOUND' | 'CONTROVERSIAL';
interface ConversionTask {
  source: string;
  destination: string;
}

interface Arguments {
  sourcePath: string;
  destinationPath: string;
  spreadsheetId: string;
}

export const handler = async ({
  sourcePath,
  destinationPath,
  spreadsheetId,
}: Arguments): Promise<void> => {
  const spinner = ora();

  spinner.start('Fetching rows');
  const spreadsheet = await Spreadsheet.open<DigitalRecordingRow>(
    spreadsheetId,
    'Consolidated'
  );
  const rows = await spreadsheet.getRows();
  spinner.succeed(`Fetched ${rows.length} rows`);

  spinner.start('Scanning directory');
  const files = await glob('**/*.*', {
    cwd: sourcePath,
    absolute: true,
    ignore: '**/_vti_cnf/**',
  });
  const filesByBaseName = groupBy(files, (fileName) =>
    path
      .basename(fileName, path.extname(fileName))
      // Some files have spaces in the end, which are removed in the spreadsheet
      // Removing trailing dots
      // Sometimes there are additional extensions, they are removed in the spreadsheet, so removing here also
      .replace(/(\s*|\.+(mp3|wav)?)$/, '')
  );
  spinner.succeed(
    `Found ${files.length} files, ${filesByBaseName.size} unique base names`
  );

  const conversionQueue = async.queue<ConversionTask>((task, callback) => {
    getBitRate(task.source)
      .then((bitRate) =>
        runProcess('ffmpeg', [
          '-hide_banner',
          '-nostats',
          '-i',
          task.source,
          '-acodec',
          'libmp3lame',
          '-b:a',
          `${Math.max(bitRate / 1000, 64)}k`,
          task.destination,
        ])
      )
      .then(() => callback(null))
      .catch(callback);
  }, os.cpus().length);
  conversionQueue.error((e, task) => {
    console.error(`Error converting ${task.source}`, e);
  });
  conversionQueue.pause();

  /**
   * @param baseFileName Base file name
   * @returns Tuple, where the first element is the status of the file and the second one is the found file path
   */
  async function findBestFile(
    baseFileName: string
  ): Promise<[Resolution, string]> {
    // Skipping derivatives
    if (/(_FINAL|\s+restored)$/.test(baseFileName)) return ['DERIVATIVE', null];

    if (!filesByBaseName.has(baseFileName)) return ['MISSING', null];
    const found = filesByBaseName.get(baseFileName);

    const durations = await Promise.all(
      found.map((filePath) => getAudioDurationInSeconds(filePath))
    );

    // Checking that all the durations are within interval of 1 second
    if (Math.abs(Math.min(...durations) - Math.max(...durations)) > 120) {
      found.forEach((filePath, index) =>
        console.log(durations[index], path.relative(sourcePath, filePath))
      );
      return ['CONTROVERSIAL', null];
    }

    // Finding the most appropriate file among all with the same name
    const bestSuitableFile = _(found)
      .sortBy(
        /**
         * Some folders are more likely to contain the original files,
         * whereas some are likely to contain derivatives like cleaned ones.
         * */
        (filePath) =>
          filePath.includes('from Brajanath Prabhu')
            ? -1
            : filePath.includes('Srila BV Narayan Maharaja  mp3')
              ? 99
              : /clean|restored/.test(filePath)
                ? 100
                : 0,
        /**
         * WMA are more likely to be the originals
         */
        (filePath) =>
          path.extname(filePath).toLowerCase() === '.wma' ? -1 : 0,
        /**
         * Longer audios first
         */
        (filePath) => -durations[found.indexOf(filePath)]
      )
      .first();

    return ['FOUND', bestSuitableFile];
  }

  // Code → Resolution
  const resolutions = new Map<string, Resolution>();

  spinner.info('Processing files to launch');
  const rowsToLaunch = _(rows)
    .filter('DIGI Code') // Only those with DIGI Code
    .filter('Launch') // Only those marked to be launched
    .filter(['Launched', null])
    .value();
  for (const {
    'DIGI Code': code,
    'File Name': fileName,
    Extension: extension,
    Directory: directory,
  } of rowsToLaunch) {
    const targetFolderPath = path.join(destinationPath, code.split('-')[0]);
    fs.mkdirSync(targetFolderPath, { recursive: true });
    const targetFilePath = path.join(targetFolderPath, `${code}.mp3`);

    if (fs.existsSync(targetFilePath)) {
      console.info(`${code} already exists`);
      continue;
    }

    const [status, filePath] = await findBestFile(fileName);
    resolutions.set(code, status);
    if (filePath) {
      const requestedFilePath = path.join(directory, fileName + extension);
      const relativeFilePath = path.relative(sourcePath, filePath);
      console.info(
        `${code} \x1b[42m${status}\x1b[0m ${relativeFilePath} ${
          relativeFilePath.toUpperCase() !== requestedFilePath.toUpperCase()
            ? `\x1b[31minstead of ${requestedFilePath}\x1b[0m` // https://logfetch.com/js-console-colors/
            : ''
        }`
      );

      void conversionQueue.push({
        source: filePath,
        destination: targetFilePath,
      });
    } else console.info(`${code} \x1b[43m${status}\x1b[0m ${fileName}`);
  }

  spinner.info('Starting conversion');
  conversionQueue.resume();
  await conversionQueue.drain();
  spinner.succeed('Conversion complete');

  spinner.start('Saving statuses into the spreadsheet');
  await spreadsheet.updateColumn(
    'File Status',
    rows.map((row) => resolutions.get(row['DIGI Code']) || null)
  );
  spinner.succeed('Saved statuses into the spreadsheet');
};
