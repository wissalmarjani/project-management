import { Module } from '@nestjs/common';
import { ProjectsModule } from 'src/modules/projects/projects.module';
import { UsersModule } from 'src/modules/users/users.module';
import { DevSeedService } from './dev-seed.service';

@Module({
  imports: [UsersModule, ProjectsModule],
  providers: [DevSeedService],
})
export class DevSeedModule {}
