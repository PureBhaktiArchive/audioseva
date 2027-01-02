import { spawn } from 'node:child_process';
import { Duration } from 'luxon';

const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg';

/** @typedef {string[]} Preset */

/** @type {Preset} */
export const convertToMp3 = [
  '-acodec',
  'libmp3lame',
  '-b:a',
  '64k',
  '-ar',
  '22050',
  // Using the best reasonable quality https://github.com/gypified/libmp3lame/blob/f416c19b3140a8610507ebb60ac7cd06e94472b8/USAGE#L491
  '-compression_level',
  '2',
  '-f',
  'mp3',
];

/** @type {Preset} */
export const copyMP3 = ['-acodec', 'copy', '-f', 'mp3'];

/**
 * @param {Record<string, string>} metadata
 * @returns {Preset}
 */
export const addMediaMetadata = (metadata) => [
  // Required because Windows only supports version up to 3 of ID3v2 tags
  '-id3v2_version',
  '3',
  // the ID3v1 version to create legacy v1.1 tags
  '-write_id3v1',
  '1',
  // Clearing all existing metadata, see https://gist.github.com/eyecatchup/0757b3d8b989fe433979db2ea7d95a01#3-cleardelete-id3-metadata
  '-map_metadata',
  '-1',
  ...Object.entries(metadata).flatMap(([name, value]) => [
    '-metadata',
    `${name}=${value || ''}`,
  ]),
];

/**
 * Transcodes the input audio using the specified presets and metadata.
 *
 * @param {import('stream').Readable} inputStream
 * @param {import('stream').Writable} outputStream
 * @param {...Preset} presets
 * @returns {Promise<number>} A duration of the transcoded audio
 */
export const transcode = (inputStream, outputStream, ...presets) => {
  const args = [
    '-hide_banner',
    '-nostats',
    '-i',
    'pipe:0',
    ...presets.flat(),
    'pipe:1',
  ];
  console.debug('Spawning ffmpeg with arguments', args.join(' '));
  const child = spawn(ffmpegPath, args);
  return new Promise((resolve, reject) => {
    let stderr = '';

    child.stderr.setEncoding('utf8');
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    // ffmpeg can exit before consuming all input, so EPIPE on stdin is expected.
    child.stdin.on('error', () => {});
    inputStream.on('error', (error) => {
      child.kill();
      reject(error);
    });
    child.on('error', (error) => {
      outputStream.destroy();
      reject(error);
    });
    child.on('close', (code, signal) => {
      if (code !== 0) {
        outputStream.destroy();
        reject(
          new Error(
            `ffmpeg exited with code ${code}${
              signal ? ` (signal ${signal})` : ''
            }: ${stderr}`
          )
        );
        return;
      }

      /**
       * Sometimes `ffprobe` cannot extract duration from a stream and returns `N/A`.
       * Therefore it is [officially suggested](https://trac.ffmpeg.org/wiki/FFprobeTips#Getdurationbydecoding)
       * to get real duration by decoding.
       *
       * Extracting the duration from the command output.
       */
      const match = /time=(\d+):(\d\d):(\d\d)(.\d+)\b/.exec(stderr);
      resolve(
        match
          ? Duration.fromObject({
              hours: Number(match[1]),
              minutes: Number(match[2]),
              seconds: Number(match[3]),
              milliseconds: Number(match[4]) * 1000,
            }).as('seconds')
          : NaN
      );
    });

    inputStream.pipe(child.stdin);
    child.stdout.pipe(outputStream, { end: true });
  });
};
