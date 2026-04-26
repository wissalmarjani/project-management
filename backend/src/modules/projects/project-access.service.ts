import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from 'src/common/enums/role.enum';
import type { JwtUser } from 'src/common/types/jwt-user';
import { ProjectMemberEntity } from './entities/project-member.entity';

/** Rôles qui voient tous les projets sans être explicitement membres. */
const PROJECT_SCOPE_ROLES: Role[] = [Role.Admin, Role.Manager, Role.ChefProjet];

@Injectable()
export class ProjectAccessService {
  constructor(
    @InjectRepository(ProjectMemberEntity)
    private readonly membersRepo: Repository<ProjectMemberEntity>,
  ) {}

  hasGlobalProjectScope(role: Role): boolean {
    return PROJECT_SCOPE_ROLES.includes(role);
  }

  async isMember(userId: string, projectId: string): Promise<boolean> {
    const row = await this.membersRepo.findOne({ where: { userId, projectId } });
    return !!row;
  }

  async assertCanAccessProject(user: JwtUser, projectId: string): Promise<void> {
    if (this.hasGlobalProjectScope(user.role)) return;
    const ok = await this.isMember(user.id, projectId);
    if (!ok) {
      throw new ForbiddenException(
        'Accès au projet refusé : vous devez être affecté à ce projet pour consulter ou modifier ces données.',
      );
    }
  }

  /** `null` = pas de filtre (tous les projets visibles). */
  async filterProjectIdsForUser(user: JwtUser): Promise<string[] | null> {
    if (this.hasGlobalProjectScope(user.role)) return null;
    const rows = await this.membersRepo.find({
      where: { userId: user.id },
      select: ['projectId'],
    });
    return rows.map((r) => r.projectId);
  }
}
