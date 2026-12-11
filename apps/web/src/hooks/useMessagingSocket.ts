import { useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';

interface UseMessagingSocketOptions {
  enabled: boolean;
  conversationId?: string;
  onNewMessage?: (payload: any) => void;
  onOfferUpdated?: (payload: any) => void;
  onMessagesRead?: (payload: any) => void;
  onNotification?: (payload: any) => void;
}

export function useMessagingSocket({
  enabled,
  conversationId,
  onNewMessage,
  onOfferUpdated,
  onMessagesRead,
  onNotification,
}: UseMessagingSocketOptions) {
  const socketRef = useRef<Socket | null>(null);
  const callbacksRef = useRef({
    onNewMessage,
    onOfferUpdated,
    onMessagesRead,
    onNotification,
  });

  callbacksRef.current = {
    onNewMessage,
    onOfferUpdated,
    onMessagesRead,
    onNotification,
  };

  useEffect(() => {
    if (!enabled) return;

    const socket = io('/messaging', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('message:new', (payload) => {
      callbacksRef.current.onNewMessage?.(payload);
    });
    socket.on('offer:updated', (payload) => {
      callbacksRef.current.onOfferUpdated?.(payload);
    });
    socket.on('message:read', (payload) => {
      callbacksRef.current.onMessagesRead?.(payload);
    });
    socket.on('notification:new', (payload) => {
      callbacksRef.current.onNotification?.(payload);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [enabled]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !enabled || !conversationId) return;

    socket.emit('conversation:join', { conversationId });
    return () => {
      socket.emit('conversation:leave', { conversationId });
    };
  }, [enabled, conversationId]);
}
