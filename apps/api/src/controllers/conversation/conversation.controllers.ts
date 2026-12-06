import type { CreateConversationRequest } from '@crew-finder/contracts';
import type { Request, Response } from 'express';
import {
  createConversation,
  getConversations,
} from '../../services/conversation.services.js';

async function httpCreateConversation(
  req: Request<Record<string, string>, unknown, CreateConversationRequest>,
  res: Response
) {
  res.status(201).json(
    await createConversation({ receiverId: req.body.receiverId }, req.user._id)
  );
}

async function httpGetConversations(req, res) {
  res.status(200).json(await getConversations(req.user._id));
}

export { httpCreateConversation, httpGetConversations };
