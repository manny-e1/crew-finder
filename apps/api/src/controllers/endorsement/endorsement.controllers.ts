import type { EndorseUserRequest } from '@crew-finder/contracts';
import type { Request, Response } from 'express';
import {
  deleteEndorsement,
  deleteEndorsements,
  endorseUser,
  getAllEndorsements,
  getEndorsementByID,
  getGivenEndorsements,
  getReceivedEndorsements,
} from '../../services/endorsement.services.js';
import { ErrorResponse } from '../../utils/errorResponse.js';
import { ROLE } from '../../constants/enums.constants.js';

async function httpEndorseUser(
  req: Request<Record<string, string>, unknown, EndorseUserRequest>,
  res: Response
) {
  await endorseUser(req.user._id, req.body.endorseeId);
  res.status(201).json({ message: 'success' });
}

async function httpGetAllEndorsements(_, res) {
  res.status(200).json(await getAllEndorsements());
}

async function httpGetEndorsementById(req, res) {
  res.status(200).json(await getEndorsementByID(req.params.id));
}

async function httpGetGivenEndorsements(req, res) {
  res.status(200).json(await getGivenEndorsements(req.user._id));
}

async function httpGetReceivedEndorsements(req, res) {
  res.status(200).json(await getReceivedEndorsements(req.params.endorseeId));
}
async function httpDeleteEndorsements(req, res) {
  res.status(200).json(await deleteEndorsements());
}
async function httpDeleteEndorsement(req, res) {
  const endorsement = await getEndorsementByID(req.params.id);
  if (
    req.user.role !== ROLE.ADMIN &&
    endorsement.endorser.toString() !== req.user._id.toString()
  ) {
    throw new ErrorResponse("You're not authorized to delete this endorsement", 403);
  }
  res.status(200).json(await deleteEndorsement(req.params.id));
}

export {
  httpEndorseUser,
  httpGetAllEndorsements,
  httpGetEndorsementById,
  httpGetGivenEndorsements,
  httpGetReceivedEndorsements,
  httpDeleteEndorsements,
  httpDeleteEndorsement,
};
