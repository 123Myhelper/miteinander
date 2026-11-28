import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { useSocket } from '@/context/SocketContext';
import { apiCall } from '@/lib/api';

interface TicketSummary {
  status: string;
  assignedToId: number | null;
}

const TICKET_EVENTS = [
  'support_ticket_new',
  'support_ticket_assigned',
  'support_ticket_closed',
  'support_ticket_claimed',
  'support_ticket_update',
] as const;

export const supportQueryKeys = {
  assignedCount: (userId?: number) => ['support', 'assigned-count', userId] as const,
};

/**
 * Number of tickets a support agent should look at: every open ticket plus the ones
 * assigned to them. Refreshes whenever the server announces a ticket change.
 */
export function useSupportAssignedCount() {
  const { token, user, isAuthenticated } = useAuth();
  const { socket } = useSocket();
  const queryClient = useQueryClient();
  const key = supportQueryKeys.assignedCount(user?.id);

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const data = await apiCall<{ tickets?: TicketSummary[] }>('/support/tickets', { token: token! });
      return (data.tickets || []).filter(
        (tk) => tk.status === 'open' || (tk.status === 'assigned' && tk.assignedToId === user?.id)
      ).length;
    },
    enabled: isAuthenticated && !!token && user?.role === 'support',
    staleTime: 30 * 1000,
  });

  useEffect(() => {
    if (!socket) return;
    const refresh = () => queryClient.invalidateQueries({ queryKey: ['support', 'assigned-count'] });
    TICKET_EVENTS.forEach((event) => socket.on(event, refresh));
    return () => {
      TICKET_EVENTS.forEach((event) => socket.off(event, refresh));
    };
  }, [socket, queryClient]);

  return query.data ?? 0;
}
