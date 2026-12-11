import { FormEvent, useEffect, useState } from 'react';
import { useAtom } from 'jotai';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { currentUserAtom } from '../atoms/localStorageAtoms';
import { useLocation } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ChatBubbleLeftRightIcon,
  PaperAirplaneIcon,
} from '@heroicons/react/24/outline';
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
  const conversationsQuery = useQuery({ queryKey: ['conversations', currentUser?.id], queryFn: getConversations, enabled: Boolean(currentUser?.id) });
  useEffect(() => {
    const conversationId = (location.state as { conversationId?: string } | null)
      ?.conversationId;
    if (conversationId) setActiveConversationId(conversationId);
  }, [location.state]);
  const activeConversation = conversationsQuery.data?.find(
    (conversation) => conversation._id === activeConversationId
  );
  const messagesQuery = useInfiniteQuery({
    queryKey: ['messages', activeConversationId],
    queryFn: ({ pageParam = 1 }) => getMessages(activeConversationId as string, Number(pageParam)),
    initialPageParam: 1,
    enabled: Boolean(activeConversationId),
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.pageCount ? lastPage.page + 1 : undefined,
  });
  useEffect(() => {
    if (messagesQuery.isSuccess) {
      queryClient.invalidateQueries({
        queryKey: ['conversations', currentUser?.id],
      });
    }
  }, [currentUser?.id, messagesQuery.isSuccess, queryClient]);
  const sendMutation = useMutation({ mutationFn: sendMessage, onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages', activeConversationId] });
      queryClient.invalidateQueries({ queryKey: ['conversations', currentUser?.id] });
    } });
  const messages = messagesQuery.data?.pages
    .slice()
    .reverse()
    .flatMap((page) => page.items) || [];

  const handleSend = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedText = text.trim();
    if (!activeConversationId || !trimmedText || sendMutation.isPending) return;
    await sendMutation.mutateAsync({ conversationId: activeConversationId, text: trimmedText });
    setText('');
  };

  const otherParticipant = activeConversation
    ? activeConversation.senderId?._id === currentUser?.id
      ? activeConversation.receiverId
      : activeConversation.senderId
    : undefined;

  return (
    <main className="page flex h-[calc(100dvh-4rem)] flex-col gap-4 md:gap-6">
      <div className={activeConversation ? 'hidden md:block' : ''}>
        <h1 className="page-title">Messages</h1>
        <p className="page-subtitle">Talk with directors and crew about roles and projects.</p>
      </div>
      <div className="card grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[20rem_1fr]">
        <aside
          className={`min-h-0 flex-col border-line md:flex md:border-r ${activeConversation ? 'hidden' : 'flex'}`}
        >
          <div className="border-b border-line-soft px-5 py-4">
            <h2 className="text-sm font-semibold text-ink">Conversations</h2>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            {conversationsQuery.isPending && <p className="p-3 text-sm text-ink-muted">Loading conversations…</p>}
            {conversationsQuery.error && <p className="p-3 text-sm text-red-600">Could not load conversations.</p>}
            {!conversationsQuery.isPending && !conversationsQuery.data?.length && (
              <div className="flex flex-col items-center px-4 py-10 text-center">
                <ChatBubbleLeftRightIcon className="h-8 w-8 text-ink-muted" />
                <p className="mt-2 text-sm text-ink-soft">Your conversations will appear here.</p>
              </div>
            )}
            <ul className="space-y-1">
              {conversationsQuery.data?.map((conversation: IConversation) => (
                <li key={conversation._id}>
                  <button
                    className={`w-full rounded-xl text-left transition-colors ${
                      conversation._id === activeConversationId ? 'bg-brand-50' : 'hover:bg-canvas'
                    }`}
                    onClick={() => setActiveConversationId(conversation._id)}
                    type="button"
                  >
                    <Conversations conversation={conversation} currentUser={{ _id: currentUser?.id ?? '' }} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
        <section className={`min-h-0 flex-col bg-canvas/50 ${activeConversation ? 'flex' : 'hidden md:flex'}`}>
          {activeConversation ? (
            <>
              <div className="flex items-center gap-3 border-b border-line-soft bg-white px-4 py-3 md:px-5">
                <button
                  aria-label="Back to conversations"
                  className="btn-ghost h-9 w-9 p-0 md:hidden"
                  onClick={() => setActiveConversationId(undefined)}
                  type="button"
                >
                  <ArrowLeftIcon className="h-5 w-5" />
                </button>
                {otherParticipant?.avatar ? (
                  <img alt="" className="h-9 w-9 rounded-full object-cover" src={otherParticipant.avatar} />
                ) : (
                  <span className="avatar h-9 w-9 text-sm">
                    {otherParticipant?.fullName?.charAt(0)?.toUpperCase() || '?'}
                  </span>
                )}
                <h2 className="truncate font-semibold text-ink">
                  {otherParticipant?.fullName}
                </h2>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6">
                {messagesQuery.hasNextPage && (
                  <div className="mb-3 text-center">
                    <button
                      className="btn-secondary btn-sm"
                      disabled={messagesQuery.isFetchingNextPage}
                      onClick={() => messagesQuery.fetchNextPage()}
                      type="button"
                    >
                      {messagesQuery.isFetchingNextPage ? 'Loading…' : 'Load older messages'}
                    </button>
                  </div>
                )}
                {messagesQuery.isLoading && <p className="text-sm text-ink-muted">Loading messages…</p>}
                {messagesQuery.error && <p className="text-sm text-red-600">Could not load messages.</p>}
                {!messagesQuery.isLoading && messages.length === 0 && (
                  <p className="mt-8 text-center text-sm text-ink-muted">Start the conversation.</p>
                )}
                {messages.map((message) => (
                  <Message key={message._id} message={message} own={message.senderId?._id === currentUser?.id} />
                ))}
              </div>
              <div className="border-t border-line-soft bg-white p-3 md:p-4">
                <form
                  className="flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pr-1.5 pl-4 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-100"
                  onSubmit={handleSend}
                >
                  <input
                    aria-label="Message"
                    className="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-ink placeholder:text-ink-muted focus:ring-0 focus:outline-none"
                    maxLength={4000}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="Write a message…"
                    value={text}
                  />
                  <button
                    className="btn-primary btn-sm py-2"
                    disabled={!text.trim() || sendMutation.isPending}
                    type="submit"
                  >
                    <PaperAirplaneIcon className="h-4 w-4" />
                    {sendMutation.isPending ? 'Sending…' : 'Send'}
                  </button>
                </form>
                {sendMutation.error && <p className="field-error px-4">Message could not be sent.</p>}
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                <ChatBubbleLeftRightIcon className="h-6 w-6" />
              </span>
              <p className="mt-3 text-sm text-ink-soft">Choose a conversation to view messages.</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default ChatPage;
