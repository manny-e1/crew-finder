import { getFlags, rescanPosts, reviewFlag } from '../../services/flag.services.js';

export async function httpGetFlags(req, res) {
  res.status(200).json(await getFlags(req.query.status));
}

export async function httpReviewFlag(req, res) {
  res.status(200).json(await reviewFlag(req.params.id, req.user._id, req.body));
}

export async function httpRescanFlags(_, res) {
  res.status(200).json(await rescanPosts());
}
