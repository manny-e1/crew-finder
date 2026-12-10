import type { UpdateUserRequest } from '@crew-finder/contracts';
import type { Request, Response } from 'express';
import {
  deleteUser,
  deleteUsers,
  getAllUsers,
  getMatchingUsers,
  getUser,
  updateSelf,
} from '../../services/user/user.services.js';
import { ErrorResponse } from '../../utils/errorResponse.js';

async function httpGetUsers(req, res) {
  const query = req.query.search ?? '';
  if (typeof query !== 'string' || query.length > 100) {
    throw new ErrorResponse('Search must be 100 characters or fewer', 400);
  }
  res.status(200).json(await getMatchingUsers(query));
}

async function httpGetAllUsers(req, res) {
  res.status(200).json(await getAllUsers());
}

// async function getMatchingUsers(req, res) {
//   const query = req.query.search ?? '';
//   const matched = await UserModel.find({
//     $or: [
//       {
//         talent: { $regex: query, $options: 'i' },
//       },
//       {
//         fullName: { $regex: query, $options: 'i' },
//       },
//       {
//         username: { $regex: query, $options: 'i' },
//       },
//       {
//         otherTalents: {
//           $in: [new RegExp(query, 'i')],
//         },
//       },
//     ],
//   });
//   res.json(matched);
// }

async function httpGetUser(req, res) {
  const user = await getUser(
    { _id: req.params.id },
    '_id fullName username role verification talent otherTalents gender address avatar bio links showcasePics showcaseVids certifications createdAt'
  );
  if (!user) throw new ErrorResponse('User does not exist', 404);
  res.status(200).json(user);
}

async function httpDeleteUser(req, res) {
  const userExists = await getUser({ _id: req.params.id });
  if (!userExists) {
    throw new ErrorResponse('User does not exist', 404);
  }
  res.status(200).json(await deleteUser(req.params.id));
}

async function httpUpdateSelf(
  req: Request<Record<string, string>, unknown, UpdateUserRequest>,
  res: Response
) {
  const body = { ...req.body };
  const files = (req.files || {}) as Record<string, Express.Multer.File[]>;
  const avatar = files.avatar?.[0];
  const showcasePics = files.showcasePics || [];

  if (avatar) body.avatar = avatar.path;
  if (showcasePics.length) {
    body.showcasePics = showcasePics.map((file) => file.path);
  }

  res.status(200).json(await updateSelf(req.user._id, body));
}

async function httpDeleteUsers(req, res) {
  res.status(200).json(await deleteUsers());
}

export {
  httpDeleteUser,
  httpGetAllUsers,
  // getMatchingUsers,
  httpDeleteUsers,
  httpUpdateSelf,
  httpGetUser,
  httpGetUsers,
};
