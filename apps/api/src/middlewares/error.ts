import { ErrorResponse } from '../utils/errorResponse.js';

function pgError(err) {
  const source = err?.cause?.code ? err.cause : err;
  return typeof source?.code === 'string' && /^[0-9A-Z]{5}$/.test(source.code) ? source : null;
}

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
  const pg = pgError(err);
  const isDuplicate = pg?.code === '23505';
  const isDuplicateApplication = isDuplicate && pg.constraint === 'applications_post_applicant_uq';
  const isBadInput = pg && ['22P02', '22001', '23502', '23514', '22007', '22008'].includes(pg.code);
  const statusCode =
    err.statusCode ||
    (isDuplicate ? 409 : isBadInput ? 400 : err.name === 'MulterError' ? 400 : 500);
  const hideMessage = statusCode >= 500 && !(err instanceof ErrorResponse && statusCode !== 500);
  res.status(statusCode).json({
    message: hideMessage
      ? 'Internal server error'
      : isBadInput
      ? 'Invalid request data'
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
