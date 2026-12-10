type AppEvents = {
  'auditionPost.created': { auditionPostId: string; authorId: string };
  'auditionPost.updated': { auditionPostId: string; authorId: string };
  'auditionPost.deleted': { auditionPostId: string; authorId: string };
};

type Listener<K extends keyof AppEvents> = (payload: AppEvents[K]) => void | Promise<void>;

const listeners: { [K in keyof AppEvents]?: Listener<K>[] } = {};

export function on<K extends keyof AppEvents>(
  event: K,
  listener: (payload: AppEvents[K]) => void | Promise<void>
): void {
  const list = (listeners[event] ??= []) as Listener<K>[];
  list.push(listener);
}

export function emit<K extends keyof AppEvents>(
  event: K,
  payload: AppEvents[K]
): Promise<void> {
  const list = (listeners[event] ?? []) as Listener<K>[];
  return Promise.allSettled(
    list.map(async (listener) => listener(payload))
  ).then((results) => {
    for (const result of results) {
      if (result.status === 'rejected') {
        console.error(`Listener for ${event} failed:`, result.reason);
      }
    }
  });
}
