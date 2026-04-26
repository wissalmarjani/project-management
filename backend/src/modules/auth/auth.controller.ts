import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthResponseDto } from './dto/auth-response.dto';
import { AzureLoginDto } from './dto/azure-login.dto';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  login(@Body() payload: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(payload);
  }

  @Post('azure')
  azureLogin(@Body() payload: AzureLoginDto): Promise<AuthResponseDto> {
    return this.authService.azureLogin(payload);
  }
}
