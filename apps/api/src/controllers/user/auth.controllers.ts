import type { SignInRequest, SignUpRequest } from '@crew-finder/contracts';
import type { Request, Response } from 'express';
import {
  createUser,
  forgotPassword,
  resetPassword,
  loginUser,
  confirmEmail,
} from '../../services/user/auth.js';
import { generatePasswordHash } from '../../utils/hashpassword.js';
import { validationResult } from 'express-validator';
import { ErrorResponse } from '../../utils/errorResponse.js';
import { ROLE } from '../../constants/enums.constants.js';

async function httpCreateUser(
  req: Request<Record<string, string>, unknown, SignUpRequest>,
  res: Response
) {
  let errorMessages = {};
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    errors.array().forEach((error) => {
      errorMessages[error.type === 'field' ? error.path : 'request'] = error.msg;
    });
    throw new ErrorResponse(JSON.stringify(errorMessages), 400);
  }

  if (req.body.role === ROLE.ADMIN) {
    throw new ErrorResponse('Admin accounts cannot be created through signup', 403);
  }

  const userInfo = {
    fullName: req.body.fullName,
    username: req.body.username,
    email: req.body.email,
    password: await generatePasswordHash(req.body.password),
    role: req.body.role,
    talent: req.body.talent,
    otherTalents: req.body.otherTalents,
    birthdate: req.body.birthdate,
    gender: req.body.gender,
    address: req.body.address,
    phoneNumber: req.body.phoneNumber,
  };
  await createUser(userInfo, process.env.WEB_APP_URL);
  return res
    .status(201)
    .json(
      'A confirmation mail has been sent to you, please confirm your email address'
    );
}

async function httpLoginUser(
  req: Request<Record<string, string>, unknown, SignInRequest>,
  res: Response
) {
  const loggedinUser = await loginUser(req.body);
  // res.cookie('token', token, {
  //   httpOnly: true,
  //   maxAge: 24 * 60 * 60 * 1000,
  // });
  return res.status(200).json(loggedinUser);
}

async function httpForgotPassword(req, res) {
  const { email } = req.body;
  return res.status(200).json(await forgotPassword(email, process.env.WEB_APP_URL));
}

async function httpResetPassword(req, res) {
  return res
    .status(200)
    .json(await resetPassword(req.body.password, req.params.resetToken));
}

async function httpConfirmEmail(req, res) {
  return res.status(200).json(await confirmEmail(req.params.confirmToken));
}

export {
  httpCreateUser,
  httpLoginUser,
  httpForgotPassword,
  httpResetPassword,
  httpConfirmEmail,
};
