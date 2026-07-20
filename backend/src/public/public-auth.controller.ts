import { Body, Controller, Param, Post } from '@nestjs/common';
import { TenantsService } from '../tenants/tenants.service';
import { ClientAuthService } from './client-auth.service';
import { RegisterClientDto } from './dto/register-client.dto';
import { LoginClientDto } from './dto/login-client.dto';

@Controller('public/:slug/auth')
export class PublicAuthController {
  constructor(
    private tenantsService: TenantsService,
    private clientAuthService: ClientAuthService,
  ) {}

  @Post('register')
  async register(@Param('slug') slug: string, @Body() dto: RegisterClientDto) {
    const tenant = await this.tenantsService.findBySlugOrThrow(slug);
    return this.clientAuthService.register(tenant.id, dto);
  }

  @Post('login')
  async login(@Param('slug') slug: string, @Body() dto: LoginClientDto) {
    const tenant = await this.tenantsService.findBySlugOrThrow(slug);
    return this.clientAuthService.login(tenant.id, dto);
  }
}
