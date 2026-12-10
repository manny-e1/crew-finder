import type { SendMessageRequest } from '@crew-finder/contracts';
import type { Request, Response } from 'express';
import {
  retrieveMessages,
  sendMessage,
} from '../../services/message.services.js';
import { ErrorResponse } from '../../utils/errorResponse.js';

async function httpSendMessage(
  req: Request<Record<string, string>, unknown, SendMessageRequest>,
  res: Response
) {
  const { conversationId, text } = req.body;
  res.status(201).json(await sendMessage({ conversationId, text }, req.user._id));
}

async function httpRetrieveMessages(req, res) {
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  const limit = req.query.limit === undefined ? 30 : Number(req.query.limit);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    !Number.isSafeInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new ErrorResponse('Page must be positive and limit must be between 1 and 100', 400);
  }
  res
    .status(200)
    .json(
      await retrieveMessages(req.params.conversationId, req.user._id, { page, limit })
    );
}

export { httpRetrieveMessages, httpSendMessage };
