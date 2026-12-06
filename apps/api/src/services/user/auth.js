import UserModel from '../../models/user.mongoose.js';
import { getUser } from './user.services.js';

import { generateToken, hashToken } from '../../utils/generateToken.js';
import { html } from '../../constants/emailHtml.js';
import { ErrorResponse } from '../../utils/errorResponse.js';
import { sendEmail } from '../../utils/sendmail.js';
import {
  generatePasswordHash,
  validatePassword,
} from '../../utils/hashpassword.js';
import { generateJWT } from '../../utils/generateJWT.js';

function getAppUrl(path, appUrl) {
  if (!appUrl) throw new ErrorResponse('WEB_APP_URL is not configured', 500);
  let baseUrl;
  try {
    baseUrl = new URL(appUrl);
  } catch (error) {
    throw new ErrorResponse('WEB_APP_URL is invalid', 500);
  }
  if (!['http:', 'https:'].includes(baseUrl.protocol)) {
    throw new ErrorResponse('WEB_APP_URL must use HTTP or HTTPS', 500);
  }
  return new URL(path, baseUrl).toString();
}

async function createUser(userInfo, appUrl) {
  const { token, hashedToken, expiration } = generateToken();
  const user = Object.assign(userInfo, {
    emailConfirmationTokenHash: hashedToken,
    emailConfirmationTokenExpiresAt: expiration,
  });

  const url = getAppUrl(`/confirm-email/${token}`, appUrl);
  const htmlMessage = html(url, true);

  const createdUser = await UserModel.create(user);
  try {
    await sendEmail({
      to: user.email,
      subject: 'Email Confirmation Request',
      text: htmlMessage,
    });
  } catch (error) {
    await UserModel.findByIdAndDelete(createdUser._id);
    throw new ErrorResponse('Confirmation email could not be sent', 500);
  }
  return createdUser;
}

async function loginUser({ email, password }) {
  const user = await getUser({ email });

  if (!user) throw new ErrorResponse('Wrong credentials', 404);
  if (!user.isActive) {
    throw new ErrorResponse(
      user.deactivatedAt
        ? 'This account has been deactivated. Contact support.'
        : 'Please confirm your email first',
      403
    );
  }
  const matchPassword = await validatePassword(password, user.password);

  if (!matchPassword) throw new ErrorResponse('Wrong credentials', 404);

  const token = await generateJWT(user._id);

  return {
    id: user._id,
    role: user.role,
    isActive: user.isActive,
    talent: user.talent,
    token,
  };
}

async function forgotPassword(email, appUrl) {
  const response = {
    success: true,
    message: 'If an account exists for that email, reset instructions will be sent.',
  };
  const user = await getUser({ email });

  if (!user) return response;

  const { token, hashedToken, expiration } = generateToken();
  user.passwordResetTokenHash = hashedToken;
  user.passwordResetTokenExpiresAt = expiration;

  const resetUrl = getAppUrl(`/reset-password/${token}`, appUrl);
  const htmlMessage = html(resetUrl);

  await user.save();

  try {
    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request',
      text: htmlMessage,
    });
    return response;
  } catch {
    user.passwordResetTokenHash = undefined;
    user.passwordResetTokenExpiresAt = undefined;

    await user.save();

    console.error('Password reset email delivery failed');
    return response;
  }
}

async function resetPassword(password, resetToken) {
  if (
    typeof password !== 'string' ||
    !/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[^a-zA-Z0-9]).{8,}$/.test(password)
  ) {
    throw new ErrorResponse('Password does not meet the minimum requirements', 400);
  }
  const resetPasswordToken = hashToken(resetToken);

  const user = await getUser({
    passwordResetTokenHash: resetPasswordToken,
    passwordResetTokenExpiresAt: {
      $gt: Date.now(),
    },
  });

  if (!user) throw new ErrorResponse('Invalid Token', 400);

  user.password = await generatePasswordHash(password);
  user.passwordResetTokenHash = undefined;
  user.passwordResetTokenExpiresAt = undefined;

  await user.save();

  return {
    success: true,
    message: 'Password Updated Success',
    token: await generateJWT(user._id),
  };
}

async function confirmEmail(confirmToken) {
  const emailConfimationToken = hashToken(confirmToken);

  const user = await getUser({
    emailConfirmationTokenHash: emailConfimationToken,
    emailConfirmationTokenExpiresAt: {
      $gt: Date.now(),
    },
  });

  if (!user) throw new ErrorResponse('Invalid Token', 400);

  user.isActive = true;
  user.emailConfirmationTokenHash = undefined;
  user.emailConfirmationTokenExpiresAt = undefined;

  await user.save();

  return {
    success: true,
    message: 'Email confirmation successful',
  };
}

export { createUser, loginUser, forgotPassword, resetPassword, confirmEmail };
