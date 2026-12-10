import type { Gender, Role, Talent, Verification } from './index.js';

export interface PublicAuthorDto {
  _id: string;
  fullName: string;
  avatar?: string;
  verification?: Verification;
}

export interface PublicAuditionPostDto {
  _id: string;
  title: string;
  text: string;
  talents: Talent[];
  ageRange: { min: number; max: number };
  languages: string[];
  gender: Gender[];
  region: string;
  isAcceptingApplication: boolean;
  applicationCount: number;
  createdAt: string;
  project?: { _id: string; title: string };
  author: PublicAuthorDto;
}

export interface PublicTalentDto {
  _id: string;
  fullName: string;
  username: string;
  role: Role;
  talent?: Talent;
  otherTalents?: Talent[];
  bio?: string;
  avatar?: string;
  showcasePics?: string[];
  showcaseVids?: string[];
  links?: string[];
  certifications?: string[];
  verification?: Verification;
  address?: { country: string; region: string };
}

export interface TelegramStatusDto {
  configured: boolean;
  linked: boolean;
  botUsername?: string;
}

export interface TelegramLinkTokenDto {
  url: string;
}
