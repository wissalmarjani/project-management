import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import jwksClient, { SigningKey } from 'jwks-rsa';

export type AzureClaims = {
  oid?: string;
  preferred_username?: string;
  email?: string;
  name?: string;
  aud?: string | string[];
  iss?: string;
};

@Injectable()
export class AzureAdStrategy {
  private readonly tenantId: string;
  private readonly clientId: string;
  private readonly jwks;

  constructor(private readonly config: ConfigService) {
    this.tenantId = this.config.get<string>('AZURE_TENANT_ID', '');
    this.clientId = this.config.get<string>('AZURE_CLIENT_ID', '');
    this.jwks = jwksClient({
      jwksUri: `https://login.microsoftonline.com/${this.tenantId}/discovery/v2.0/keys`,
      cache: true,
      rateLimit: true,
    });
  }

  private async getPublicKey(kid: string): Promise<string> {
    const key = (await this.jwks.getSigningKey(kid)) as SigningKey;
    return key.getPublicKey();
  }

  async validateAzureToken(token: string): Promise<AzureClaims> {
    if (!this.tenantId || !this.clientId) {
      throw new UnauthorizedException('Azure AD configuration missing');
    }

    const decoded = jwt.decode(token, { complete: true });
    const kid = decoded && typeof decoded === 'object' && decoded.header?.kid;
    if (!kid) {
      throw new UnauthorizedException('Invalid Azure token header');
    }

    const publicKey = await this.getPublicKey(kid);
    const payload = jwt.verify(token, publicKey, {
      algorithms: ['RS256'],
      audience: this.clientId,
      issuer: `https://login.microsoftonline.com/${this.tenantId}/v2.0`,
    }) as AzureClaims;

    if (!payload.oid || !(payload.preferred_username || payload.email)) {
      throw new UnauthorizedException('Azure token missing user claims');
    }

    return payload;
  }
}
