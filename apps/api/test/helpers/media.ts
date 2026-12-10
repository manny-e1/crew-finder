import type { MediaStore } from '../../src/utils/uploadMedia.js';

export function makeFakeStore() {
  const uploaded: string[] = [];
  const destroyed: string[] = [];
  let n = 0;
  const store: MediaStore = {
    async upload() {
      n += 1;
      const publicId = `fake/asset${n}`;
      uploaded.push(publicId);
      return {
        url: `https://media.test/${publicId}.mp4`,
        publicId,
        thumbnailUrl: `https://media.test/${publicId}.jpg`,
        durationSec: 12,
      };
    },
    async destroy(publicId) {
      destroyed.push(publicId);
    },
  };
  return { store, uploaded, destroyed };
}

const pad = (b: Buffer, size = 64) => Buffer.concat([b, Buffer.alloc(size)]);

export const mp4Bytes = () =>
  pad(Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypmp42')]));
export const pngBytes = () =>
  pad(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
export const wavBytes = () =>
  pad(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVE')]));
