'use client';

import { ApolloClient, HttpLink, InMemoryCache, split } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { getMainDefinition } from '@apollo/client/utilities';
import { createClient } from 'graphql-ws';

const httpLink = new HttpLink({ uri: process.env.NEXT_PUBLIC_API_URL + '/graphql' });

// Subscriptions (streaming tutor IA, leaderboard en vivo) por WebSocket.
const wsLink = new GraphQLWsLink(
  createClient({
    url: (process.env.NEXT_PUBLIC_API_WS_URL ?? '') + '/graphql',
    connectionParams: async () => ({ authorization: await getAccessToken() }),
  }),
);

export const apollo = new ApolloClient({
  cache: new InMemoryCache(),
  link: split(
    ({ query }) => {
      const def = getMainDefinition(query);
      return def.kind === 'OperationDefinition' && def.operation === 'subscription';
    },
    wsLink,
    httpLink,
  ),
});

async function getAccessToken(): Promise<string> {
  // Auth0 SPA SDK / NextAuth session — implementación en lib/auth.ts
  return `Bearer ${''}`;
}
