import { Role } from 'src/common/enums/role.enum';

export type JwtUser = { id: string; email: string; role: Role; fullName: string };
