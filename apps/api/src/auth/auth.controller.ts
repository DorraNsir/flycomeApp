import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ThrottlerGuard } from '@nestjs/throttler';
import {
  type LoginRequest,
  type LoginResponse,
  loginSchema,
  PATENTE_FIELD,
  PATENTE_MAX_BYTES,
  type Registration,
  registrationSchema,
  type RepairerAccount,
} from '@flycome/shared';

// Loads the global Express.Multer types.
import type {} from 'multer';

import { ZodPipe } from '../common/zod.pipe.js';
import { AuthGuard, CurrentAccount, CurrentToken } from './auth.guard.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  /** Multipart, because of the optional patente photo. */
  @Post('register')
  @HttpCode(204)
  @UseGuards(ThrottlerGuard)
  @UseInterceptors(
    FileInterceptor(PATENTE_FIELD, { limits: { fileSize: PATENTE_MAX_BYTES, files: 1 } }),
  )
  async register(
    @Body(new ZodPipe(registrationSchema)) body: Registration,
    @UploadedFile() patente?: Express.Multer.File,
  ): Promise<void> {
    await this.auth.register(body, patente?.buffer);
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  login(@Body(new ZodPipe(loginSchema)) body: LoginRequest): Promise<LoginResponse> {
    return this.auth.login(body);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentAccount() account: RepairerAccount): RepairerAccount {
    return account;
  }

  @Post('logout')
  @HttpCode(204)
  @UseGuards(AuthGuard)
  async logout(@CurrentToken() token: string): Promise<void> {
    await this.auth.logout(token);
  }
}
