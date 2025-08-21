import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private readonly jwt: JwtService) {}

  issueToken(userId: number) {
    return this.jwt.sign({ sub: userId });
  }

  verifyToken(token: string | undefined) {
    if (!token) throw new UnauthorizedException('Missing token');
    try {
      const payload = this.jwt.verify(token);
      return payload; // contains sub
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
