import { ErrorResponse } from '../utils/errorResponse.js';

function notFound(req, res, next) {
  const error = new ErrorResponse(
    `Not Found - ${req.method} ${req.originalUrl}`,
    404
  );
  next(error);
}

function IsJsonString(str) {
  try {
    JSON.parse(str);
  } catch (e) {
    return false;
  }
  return true;
}

function errorCatcher(fn) {
  return (req, res, next) => {
    return Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function errorHandler(err, _, res, next) {
  const isDuplicate = err.code === 11000;
  const isDuplicateApplication =
    isDuplicate && err.keyPattern?.auditionPostId && err.keyPattern?.applicantId;
  const statusCode = err.statusCode || (isDuplicate ? 409 : err.name === 'MulterError' ? 400 : 500);
  const hideMessage = statusCode >= 500 && !(err instanceof ErrorResponse && statusCode !== 500);
  res.status(statusCode).json({
    message: hideMessage
      ? 'Internal server error'
      : isDuplicate
      ? isDuplicateApplication
        ? 'You have already applied to this audition'
        : 'A record with these details already exists'
      : IsJsonString(err.message)
      ? JSON.parse(err.message)
      : err.message,
  });
}

export { notFound, errorCatcher, errorHandler };
