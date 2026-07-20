import {
  Injectable,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { TokenService } from '../auth/token.service';
import { RegisterClientDto } from './dto/register-client.dto';
import { LoginClientDto } from './dto/login-client.dto';

@Injectable()
export class ClientAuthService {
  constructor(
    private prisma: PrismaService,
    private tokenService: TokenService,
  ) {}

  async register(tenantId: string, dto: RegisterClientDto) {
    const existing = await this.prisma.user.findFirst({
      where: { tenantId, email: dto.email },
    });
    if (existing)
      throw new ConflictException(
        'Ya existe una cuenta con ese correo en esta tienda',
      );

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        tenantId,
        email: dto.email,
        passwordHash,
        name: dto.name,
        role: 'CLIENT',
        client: {
          create: { tenantId, name: dto.name, phone: dto.phone },
        },
      },
      include: { client: true },
    });

    return this.tokenService.buildTokens(user.id, tenantId, user.role);
  }

  async login(tenantId: string, dto: LoginClientDto) {
    const user = await this.prisma.user.findFirst({
      where: { tenantId, email: dto.email, role: 'CLIENT' },
    });
    if (!user || !user.isActive)
      throw new UnauthorizedException('Credenciales inválidas');

    const matches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!matches) throw new UnauthorizedException('Credenciales inválidas');

    return this.tokenService.buildTokens(user.id, tenantId, user.role);
  }
}
