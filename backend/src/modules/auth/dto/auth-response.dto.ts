import { Role } from 'src/common/enums/role.enum';

export class AuthResponseDto {
  accessToken!: string;
  tokenType!: string;
  expiresIn!: string;
  user!: {
    id: string;
    email: string;
    fullName: string;
    role: Role;
  };
}
