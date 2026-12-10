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
export type Verification = 'FAMOUS' | 'ENDORSED';
export type ApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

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
  createdAt: string | Date;
}

export interface ApplicationStatusEventDto {
  status: ApplicationStatus;
  changedAt: string;
  changedBy?: Pick<UserDto, '_id' | 'fullName' | 'role'>;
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
