import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Role } from 'src/common/enums/role.enum';
import { ProjectStatus } from 'src/common/enums/project-status.enum';
import { ProjectsService } from 'src/modules/projects/projects.service';
import { UsersService } from 'src/modules/users/users.service';
import { mkdirSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';

@Injectable()
export class DevSeedService implements OnApplicationBootstrap {
  private readonly log = new Logger(DevSeedService.name);

  constructor(
    private readonly users: UsersService,
    private readonly projects: ProjectsService,
  ) {}

  async onApplicationBootstrap() {
    const seed = process.env.DEV_SEED === 'true' || process.env.DATABASE_USE_SQLITE === 'true';
    if (!seed) return;

    const sqlitePath = process.env.SQLITE_PATH;
    if (process.env.DATABASE_USE_SQLITE === 'true' && sqlitePath && /[\\/]/.test(sqlitePath)) {
      const dir = dirname(sqlitePath);
      if (dir && dir !== '.' && !existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
    }

    const userCount = await this.users.count();
    if (userCount === 0) {
      const email = process.env.DEV_ADMIN_EMAIL ?? 'admin@local.test';
      const password = process.env.DEV_ADMIN_PASSWORD ?? 'Admin123!';
      await this.users.create({
        email,
        password,
        fullName: 'Administrateur local',
        role: Role.Admin,
      });
      this.log.log(`Compte local cree : ${email} (mot de passe : voir DEV_ADMIN_PASSWORD ou defaut Admin123!)`);
    }

    const projects = await this.projects.findAllProjects();
    if (projects.length === 0) {
      await this.projects.createProject({
        name: 'Projet demonstration',
        description: 'Donnees pour tests hors Docker / hors Azure',
        status: ProjectStatus.Planned,
        plannedStartDate: '2026-01-01',
        plannedEndDate: '2026-12-31',
        budgetPlanned: 100_000,
        budgetConsumed: 0,
      });
      this.log.log('Projet "Projet demonstration" cree.');
    }
  }
}
