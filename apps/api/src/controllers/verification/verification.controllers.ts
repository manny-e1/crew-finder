import {
  createVerificationRequest,
  getMyVerificationRequest,
  getVerificationRequests,
  reviewVerificationRequest,
  revokeBadge,
} from '../../services/verification.services.js';

export async function httpCreateVerificationRequest(req, res) {
  res.status(201).json(await createVerificationRequest(req.body, req.user._id));
}

export async function httpGetMyVerificationRequest(req, res) {
  res.status(200).json(await getMyVerificationRequest(req.user._id));
}

export async function httpGetVerificationRequests(req, res) {
  res.status(200).json(await getVerificationRequests(req.query.status));
}

export async function httpReviewVerificationRequest(req, res) {
  res.status(200).json(await reviewVerificationRequest(req.params.id, req.user._id, req.body));
}

export async function httpRevokeBadge(req, res) {
  await revokeBadge(req.params.userId);
  res.status(200).json({ message: 'Success' });
}
