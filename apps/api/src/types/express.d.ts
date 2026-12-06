import type { Types } from 'mongoose';

declare global {
  namespace Express {
    interface Request {
      user: {
        _id: Types.ObjectId;
        role: string;
        isActive: boolean;
        fullName?: string;
        email?: string;
        username?: string;
        talent?: string;
        otherTalents?: string[];
        gender?: string;
        address?: { country: string; region: string };
      };
    }
  }
}

export {};
