import jwt from 'jsonwebtoken';
import { getUser } from '../services/user/user.services.js';
import { ErrorResponse } from '../utils/errorResponse.js';

export async function isAuthenticated(req, _, next) {
  let token =
    req.headers.authorization && req.headers.authorization.split(' ')[1];
  if (token) {
    try {
      const secret = process.env.SECRET_KEY;
      if (!secret) throw new ErrorResponse('Not Authenticated', 401);
      const payload = jwt.verify(token, secret);
      if (typeof payload === 'string' || !('id' in payload)) {
        throw new ErrorResponse('Not Authenticated', 401);
      }
      const { id } = payload;
      const currentUser = await getUser(
        {
          _id: id,
        },
        {
          _id: 1,
          fullName: 1,
          email: 1,
          username: 1,
          role: 1,
          isActive: 1,
          talent: 1,
          otherTalents: 1,
          gender: 1,
          address: 1,
        }
      );
      if (!currentUser || !currentUser.isActive) {
        throw new ErrorResponse('Not Authenticated', 401);
      }
      req.user = currentUser;
      next();
    } catch (error) {
      throw new ErrorResponse('Not Authenticated', 401);
    }
  } else {
    throw new ErrorResponse('Not Authenticated, no token', 401);
  }
}
