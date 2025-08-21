import { Controller, Post, Res, Body, Get, Req, HttpCode } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Response, Request } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  login(@Body() body: { userId: number }, @Res({ passthrough: true }) res: Response) {
    const token = this.authService.issueToken(body.userId);
    res.cookie('auth', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      maxAge: 1000 * 60 * 60,
    });
    return { ok: true };
  }

  @Get('me')
  me(@Req() req: Request) {
    const token = req.cookies?.auth;
    const payload = this.authService.verifyToken(token);
    return { userId: payload.sub };
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('auth');
    return { ok: true };
  }
}
