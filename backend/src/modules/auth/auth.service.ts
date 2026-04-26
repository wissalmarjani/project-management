import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Role } from 'src/common/enums/role.enum';
import { UsersService } from '../users/users.service';
import { AzureLoginDto } from './dto/azure-login.dto';
import { LoginDto } from './dto/login.dto';
import { AzureAdStrategy } from './strategies/azure-ad.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly azureAdStrategy: AzureAdStrategy,
  ) {}

  private async issueToken(user: {
    id: string;
    email: string;
    fullName: string;
    role: Role;
  }) {
    const tokenPayload = {
      sub: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    };

    return {
      accessToken: await this.jwtService.signAsync(tokenPayload),
      tokenType: 'Bearer',
      expiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
      user,
    };
  }

  async login(payload: LoginDto) {
    const user = await this.usersService.findByEmail(payload.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const isValid = await bcrypt.compare(payload.password, user.passwordHash);
    if (!isValid) throw new UnauthorizedException('Invalid credentials');

    return this.issueToken({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });
  }

  async azureLogin(payload: AzureLoginDto) {
    const claims = await this.azureAdStrategy.validateAzureToken(payload.token);
    const email = claims.preferred_username ?? claims.email;
    const fullName = claims.name ?? 'Collaborateur';

    if (!email || !claims.oid) {
      throw new UnauthorizedException('Azure claims are incomplete');
    }

    const user = await this.usersService.findOrCreateFromAzure({
      email,
      fullName,
      azureObjectId: claims.oid,
    });

    return this.issueToken({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });
  }
}
