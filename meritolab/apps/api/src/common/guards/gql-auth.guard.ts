import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

export interface AuthUser {
  id: string;
  role: 'STUDENT' | 'EDITOR' | 'MODERATOR' | 'ADMIN';
  email?: string;
}

/**
 * Valida el JWT emitido por Auth0 (RS256, JWKS) tanto en peticiones HTTP como
 * en la conexión WebSocket de subscriptions (connectionParams.authorization).
 */
@Injectable()
export class GqlAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const ctx = GqlExecutionContext.create(context).getContext();
    const token = extractBearer(
      ctx.req?.headers?.authorization ?? ctx.connectionParams?.authorization,
    );
    if (!token) throw new UnauthorizedException();

    ctx.user = await verifyAuth0Jwt(token); // jose.jwtVerify contra JWKS cacheado
    return true;
  }
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser =>
    GqlExecutionContext.create(context).getContext().user,
);

function extractBearer(header?: string): string | null {
  if (!header?.startsWith('Bearer ')) return null;
  return header.slice(7);
}

declare function verifyAuth0Jwt(token: string): Promise<AuthUser>;
