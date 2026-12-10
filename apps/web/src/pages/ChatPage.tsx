import { FormEvent, useEffect, useState } from 'react';
import { useAtom } from 'jotai';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { currentUserAtom } from '../atoms/localStorageAtoms';
import { useLocation } from 'react-router-dom';
import Conversations from '../components/Conversations';
import Message from '../components/Message';
import {
  getConversations,
  getMessages,
  IConversation,
  sendMessage,
} from '../services/messagingService';

function ChatPage() {
  const [currentUser] = useAtom(currentUserAtom);
  const [activeConversationId, setActiveConversationId] = useState<string>();
  const [text, setText] = useState('');
  const location = useLocation();
  const queryClient = useQueryClient();
  const conversationsQuery = useQuery(
    ['conversations', currentUser?.id],
    getConversations,
    { enabled: Boolean(currentUser?.id) }
  );
  useEffect(() => {
    const conversationId = (location.state as { conversationId?: string } | null)
      ?.conversationId;
    if (conversationId) setActiveConversationId(conversationId);
  }, [location.state]);
  const activeConversation = conversationsQuery.data?.find(
    (conversation) => conversation._id === activeConversationId
  );
  const messagesQuery = useInfiniteQuery(
    ['messages', activeConversationId],
    ({ pageParam = 1 }) => getMessages(activeConversationId as string, pageParam),
    {
      enabled: Boolean(activeConversationId),
      getNextPageParam: (lastPage) =>
        lastPage.page < lastPage.pageCount ? lastPage.page + 1 : undefined,
      onSuccess: () =>
        queryClient.invalidateQueries({
          queryKey: ['conversations', currentUser?.id],
        }),
    }
  );
  const sendMutation = useMutation(sendMessage, {
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', activeConversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations', currentUser?.id] });
    },
  });
  const messages = messagesQuery.data?.pages
    .slice()
    .reverse()
    .flatMap((page) => page.items) || [];

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedText = text.trim();
    if (!activeConversationId || !trimmedText || sendMutation.isLoading) return;
    await sendMutation.mutateAsync({ conversationId: activeConversationId, text: trimmedText });
    setText('');
  };

  return (
    <main className="mx-auto mt-6 grid h-[calc(100vh-7rem)] max-w-6xl grid-cols-1 overflow-hidden rounded-lg bg-white shadow-sm md:grid-cols-[18rem_1fr]">
      <aside className="overflow-y-auto border-b border-gray-200 md:border-b-0 md:border-r">
        <h1 className="border-b px-4 py-4 text-lg font-semibold">Messages</h1>
        {conversationsQuery.isLoading && <p className="p-4 text-sm text-gray-500">Loading conversations…</p>}
        {conversationsQuery.error && <p className="p-4 text-sm text-red-600">Could not load conversations.</p>}
        {!conversationsQuery.isLoading && !conversationsQuery.data?.length && (
          <p className="p-4 text-sm text-gray-500">Your conversations will appear here.</p>
        )}
        <ul>
          {conversationsQuery.data?.map((conversation: IConversation) => (
            <li key={conversation._id}>
              <button
                className={`w-full text-left ${conversation._id === activeConversationId ? 'bg-indigo-50' : ''}`}
                onClick={() => setActiveConversationId(conversation._id)}
                type="button"
              >
                <Conversations conversation={conversation} currentUser={{ _id: currentUser?.id }} />
              </button>
            </li>
          ))}
        </ul>
      </aside>
      <section className="flex min-h-0 flex-col">
        {activeConversation ? (
          <>
            <h2 className="border-b px-5 py-4 font-medium">
              {activeConversation.senderId?._id === currentUser?.id
                ? activeConversation.receiverId?.fullName
                : activeConversation.senderId?.fullName}
            </h2>
            <div className="flex-1 overflow-y-auto px-5 py-3">
              {messagesQuery.hasNextPage && (
                <div className="mb-3 text-center">
                  <button
                    className="text-sm text-indigo-700 disabled:opacity-50"
                    disabled={messagesQuery.isFetchingNextPage}
                    onClick={() => messagesQuery.fetchNextPage()}
                    type="button"
                  >
                    {messagesQuery.isFetchingNextPage ? 'Loading…' : 'Load older messages'}
                  </button>
                </div>
              )}
              {messagesQuery.isLoading && <p className="text-sm text-gray-500">Loading messages…</p>}
              {messagesQuery.error && <p className="text-sm text-red-600">Could not load messages.</p>}
              {!messagesQuery.isLoading && messages.length === 0 && (
                <p className="mt-8 text-center text-sm text-gray-500">Start the conversation.</p>
              )}
              {messages.map((message) => (
                <Message key={message._id} message={message} own={message.senderId?._id === currentUser?.id} />
              ))}
            </div>
            <form className="flex gap-3 border-t p-4" onSubmit={handleSend}>
              <input
                className="min-w-0 flex-1 rounded border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                maxLength={4000}
                onChange={(event) => setText(event.target.value)}
                placeholder="Write a message…"
                value={text}
              />
              <button
                className="rounded bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
                disabled={!text.trim() || sendMutation.isLoading}
                type="submit"
              >
                {sendMutation.isLoading ? 'Sending…' : 'Send'}
              </button>
            </form>
            {sendMutation.error && <p className="px-4 pb-3 text-sm text-red-600">Message could not be sent.</p>}
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center p-6 text-center text-gray-500">
            Choose a conversation to view messages.
          </div>
        )}
      </section>
    </main>
  );
}

export default ChatPage;
