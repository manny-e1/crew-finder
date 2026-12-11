declare global {
  namespace Express {
    interface Request {
      user: {
        _id: string;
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
