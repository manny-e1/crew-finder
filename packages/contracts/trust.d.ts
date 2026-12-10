import type { AuditionPostDto, UserDto } from './index.js';

export type VerificationRequestStatus = 'pending' | 'approved' | 'rejected';
export type GrantableBadge = 'VERIFIED' | 'FAMOUS';
export interface CreateVerificationRequest {
  note: string;
  links: string[];
}
export interface ReviewVerificationRequest {
  decision: 'approved' | 'rejected';
  badge?: GrantableBadge;
  adminNote: string;
}
export interface VerificationRequestDto {
  _id: string;
  user: Pick<UserDto, '_id' | 'fullName' | 'role' | 'talent' | 'verification'>;
  note: string;
  links: string[];
  status: VerificationRequestStatus;
  badge?: GrantableBadge;
  adminNote?: string;
  reviewedAt?: string;
  createdAt: string;
}
export type ScamSignalCode = 'UPFRONT_FEE' | 'OFF_PLATFORM_CONTACT';
export interface ScamSignalDto {
  code: ScamSignalCode;
  severity: 'high' | 'medium';
  excerpt: string;
}
export type FlagStatus = 'open' | 'dismissed' | 'actioned';
export type FlagAction = 'none' | 'close_post' | 'delete_post';
export interface ReviewFlagRequest {
  decision: 'dismissed' | 'actioned';
  action: FlagAction;
  adminNote: string;
}
export interface PostFlagDto {
  _id: string;
  auditionPost: Pick<AuditionPostDto, '_id' | 'title' | 'text'>;
  author: Pick<UserDto, '_id' | 'fullName' | 'verification'>;
  signals: ScamSignalDto[];
  status: FlagStatus;
  action: FlagAction;
  adminNote?: string;
  reviewedAt?: string;
  createdAt: string;
}
