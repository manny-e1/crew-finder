export * from './pipeline.js';
export * from './sharing.js';
export * from './media.js';
export * from './trust.js';
export * from './projects.js';

export type Role = 'ADMIN' | 'PRO_DIRECTOR' | 'APPLICANT';
export type Talent =
  | 'ACTOR'
  | 'PRODUCER'
  | 'DIRECTOR'
  | 'SCREEN WRITER'
  | 'EXECUTIVE PRODUCER'
  | 'PRODUCTION MANAGER'
  | 'SCRIPT SUPERVISOR'
  | 'LOCATION MANAGER'
  | 'LOCATION SCOUT'
  | 'CINEMATOGRAPHER'
  | 'CAMERA OPERATOR'
  | 'BOOM OPERATOR'
  | 'GRIP'
  | 'GAFFER'
  | 'BEST BOY'
  | 'PRODUCTION DESIGNER'
  | 'ART DIRECTOR'
  | 'MAKE-UP ARTIST'
  | 'COSTUME'
  | 'EDITOR'
  | 'COMPOSER';
export type Gender = 'MALE' | 'FEMALE';
export type Verification = 'FAMOUS' | 'ENDORSED' | 'VERIFIED';
export type ApplicationStatus =
  | 'APPLIED'
  | 'SHORTLISTED'
  | 'CALLBACK'
  | 'OFFERED'
  | 'BOOKED'
  | 'REJECTED';
export type ReportDecision = 'pending' | 'dismissed' | 'actioned';
export type ReportAction = 'none' | 'deactivate';

export interface SuccessResponse {
  message: string;
}

export interface PageDto<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pageCount: number;
}

export interface SignInRequest {
  email: string;
  password: string;
}

export interface SignUpRequest {
  fullName: string;
  username: string;
  email: string;
  password: string;
  birthdate: string;
  address: { country: string; region: string };
  phoneNumber: string;
  role: Role;
  talent: Talent;
  otherTalents?: Talent[];
  gender: Gender;
}

export interface SignInResponse {
  id: string;
  fullName?: string;
  role: Role;
  isActive: boolean;
  talent?: Talent;
  token: string;
}

export interface UpdateUserRequest {
  fullName?: string;
  avatar?: string;
  bio?: string;
  gender?: Gender;
  address?: { country?: string; region?: string };
  talent?: Talent;
  phoneNumber?: string;
  otherTalents?: Talent[];
  links?: string[];
  showcasePics?: string[];
  showcaseVids?: string[];
  certifications?: string[];
}

export interface UserDto {
  _id: string;
  fullName?: string;
  email?: string;
  role: Role;
  verification?: Verification;
  talent?: Talent;
  username?: string;
  phoneNumber?: string;
  otherTalents?: Talent[];
  bio?: string;
  links?: string[];
  avatar?: string;
  showcasePics?: string[];
  showcaseVids?: string[];
  certifications?: string[];
  birthdate?: string | Date;
  gender?: Gender;
  address?: { country: string; region: string };
}

export interface CreateApplicationRequest {
  auditionPostId: string;
  applicationLetter: string;
}

export interface UpdateApplicationRequest {
  applicationLetter?: string;
  applicationStatus?: ApplicationStatus;
}

export interface CreateConversationRequest {
  receiverId: string;
}

export interface CreatedConversationDto {
  _id: string;
}

export interface CheckFavoriteResponse {
  message: 'Found' | 'Not Found';
}

export interface SendMessageRequest {
  conversationId: string;
  text: string;
}

export interface ReportUserRequest {
  reportedUser: string;
  reason: string;
}

export interface ReviewReportRequest {
  decision: Exclude<ReportDecision, 'pending'>;
  action: ReportAction;
  adminNote: string;
}

export interface EndorseUserRequest {
  endorseeId: string;
}

export interface CreateFavoriteRequest {
  auditionPostId: string;
}

export interface CreateAuditionPostRequest {
  title?: string;
  text?: string;
  talents?: Talent[];
  ageRange?: { min: number; max: number };
  languages?: string[];
  gender?: Gender[];
  region?: string;
  endorsementCount?: number;
}

export interface UpdateAuditionPostRequest {
  title?: string;
  text?: string;
  talents?: Talent[];
  ageRange?: { min: number; max: number };
  languages?: string[];
  gender?: Gender[];
  region?: string;
  isAcceptingApplication?: boolean;
}

export interface AuditionPostDto {
  _id: string;
  author: UserDto;
  title: string;
  text: string;
  talents: Talent[];
  applicationCount: number;
  ageRange: { min: number; max: number };
  languages: string[];
  gender: Gender[];
  region: string;
  endorsementCount: number;
  isAcceptingApplication: boolean;
  project?: string;
  createdAt: string | Date;
}

export interface ApplicationStatusEventDto {
  status: ApplicationStatus;
  changedAt: string;
  changedBy?: Pick<UserDto, '_id' | 'fullName' | 'role'>;
  note?: string;
}

export interface ApplicationDto {
  _id: string;
  auditionPostId: AuditionPostDto;
  applicantId: UserDto;
  applicationLetter: string;
  applicationStatus: ApplicationStatus;
  statusHistory?: ApplicationStatusEventDto[];
  createdAt?: string;
}

export type ConversationParticipantDto = Pick<
  UserDto,
  '_id' | 'fullName' | 'avatar' | 'role'
>;

export interface ConversationDto {
  _id: string;
  senderId: ConversationParticipantDto;
  receiverId: ConversationParticipantDto;
  unreadCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface MessageDto {
  _id: string;
  conversationId: string;
  senderId: Pick<UserDto, '_id' | 'fullName' | 'role'>;
  text: string;
  createdAt: string;
  readAt?: string | null;
}

export type MessagePageDto = PageDto<MessageDto>;

export interface FavoriteDto {
  _id: string;
  auditionPost: AuditionPostDto;
}

export interface EndorsementDto {
  _id: string;
  endorser: string | Pick<UserDto, '_id' | 'fullName' | 'role' | 'verification'>;
  endorsee: string | Pick<UserDto, '_id' | 'fullName' | 'role' | 'verification'>;
}

export interface ReportDto {
  _id: string;
  reporter: Pick<UserDto, '_id' | 'fullName' | 'role'>;
  reportedUser: Pick<UserDto, '_id' | 'fullName' | 'role'> & { isActive?: boolean };
  reason: string;
  decision: ReportDecision;
  action: ReportAction;
  adminNote?: string;
  reviewedBy?: Pick<UserDto, '_id' | 'fullName' | 'role'>;
  reviewedAt?: string;
  createdAt: string;
}

export interface ReportRecordDto extends Omit<ReportDto, 'reporter' | 'reportedUser' | 'reviewedBy'> {
  reporter: string;
  reportedUser: string;
  reviewedBy?: string;
}
