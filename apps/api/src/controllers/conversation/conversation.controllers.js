import {
  createConversation,
  getConversations,
} from '../../services/conversation.services.js';

async function httpCreateConversation(req, res) {
  res.status(201).json(
    await createConversation({ receiverId: req.body.receiverId }, req.user._id)
  );
}

async function httpGetConversations(req, res) {
  res.status(200).json(await getConversations(req.user._id));
}

export { httpCreateConversation, httpGetConversations };
