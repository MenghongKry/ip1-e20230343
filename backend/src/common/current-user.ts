import {
  BadRequestException,
  createParamDecorator,
  ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import { ParseIdPipe } from './parse-id.js';

// TEMPORARY until login exists (week 10): the client says who it is with an
// `X-User-Id: <users.id>` header, for example `X-User-Id: 1`. Week 10 replaces this with
// the user from the JWT (request.user set by JwtAuthGuard), so services already take a
// userId argument. A header that is not an id ("abc") is a 400.
export const CurrentUserId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): number | undefined => {
    const value = ctx.switchToHttp().getRequest<Request>().headers['x-user-id'];
    if (typeof value !== 'string') return undefined;
    try {
      return new ParseIdPipe().transform(value);
    } catch {
      throw new BadRequestException('X-User-Id must be a user id like 1');
    }
  },
);
