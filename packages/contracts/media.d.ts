export type MediaKind = 'REEL' | 'VOICE' | 'SELF_TAPE';

export interface MediaAssetDto {
  _id: string;
  owner: string;
  kind: MediaKind;
  title?: string;
  url: string;
  thumbnailUrl?: string;
  durationSec?: number;
  format?: string;
  createdAt: string;
}

export interface UserMediaDto {
  reels: MediaAssetDto[];
  voiceSamples: MediaAssetDto[];
}

export interface SelfTapeIdsDto {
  applicationIds: string[];
}
