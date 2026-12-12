import { eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { users } from '../../db/schema.js';
import { addressColumns, userJson } from '../../db/shape.js';
import { getUserRow, updateUserRow } from './user.services.js';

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

  const { address, ...values } = user;
  const [createdUser] = await db
    .insert(users)
    .values({ ...values, birthdate: new Date(values.birthdate), ...addressColumns(address) })
    .returning();
  try {
    await sendEmail({
      to: user.email,
      subject: 'Email Confirmation Request',
      text: htmlMessage,
    });
  } catch (error) {
    await db.delete(users).where(eq(users._id, createdUser._id));
    throw new ErrorResponse('Confirmation email could not be sent', 500);
  }
  return userJson(createdUser);
}

async function loginUser({ email, password }) {
  const user = typeof email === 'string' ? await getUserRow({ email }) : null;
  const signInError = new ErrorResponse(
    'Unable to sign in. Check your details or confirm your email.',
    401
  );

  if (!user || !user.isActive) throw signInError;
  const matchPassword = await validatePassword(password, user.password);

  if (!matchPassword) throw signInError;

  const token = await generateJWT(user._id);

  return {
    id: user._id,
    fullName: user.fullName,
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
  const user = typeof email === 'string' ? await getUserRow({ email }) : null;

  if (!user) return response;

  const { token, hashedToken, expiration } = generateToken();
  const resetUrl = getAppUrl(`/reset-password/${token}`, appUrl);
  const htmlMessage = html(resetUrl);

  await updateUserRow(user._id, {
    passwordResetTokenHash: hashedToken,
    passwordResetTokenExpiresAt: new Date(expiration),
  });

  try {
    await sendEmail({
      to: user.email,
      subject: 'Password Reset Request',
      text: htmlMessage,
    });
    return response;
  } catch {
    await updateUserRow(user._id, { passwordResetTokenHash: null, passwordResetTokenExpiresAt: null });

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

  const user = await getUserRow({
    passwordResetTokenHash: resetPasswordToken,
    passwordResetTokenExpiresAt: {
      $gt: new Date(),
    },
  });

  if (!user) throw new ErrorResponse('Invalid Token', 400);

  await updateUserRow(user._id, {
    password: await generatePasswordHash(password),
    passwordResetTokenHash: null,
    passwordResetTokenExpiresAt: null,
  });

  return {
    success: true,
    message: 'Password Updated Success',
    token: await generateJWT(user._id),
  };
}

async function confirmEmail(confirmToken) {
  const emailConfimationToken = hashToken(confirmToken);

  const user = await getUserRow({
    emailConfirmationTokenHash: emailConfimationToken,
    emailConfirmationTokenExpiresAt: {
      $gt: Date.now(),
    },
  });

  if (!user) throw new ErrorResponse('Invalid Token', 400);

  await updateUserRow(user._id, {
    isActive: true,
    emailConfirmationTokenHash: null,
    emailConfirmationTokenExpiresAt: null,
  });

  return {
    success: true,
    message: 'Email confirmation successful',
  };
}

export { createUser, loginUser, forgotPassword, resetPassword, confirmEmail };
