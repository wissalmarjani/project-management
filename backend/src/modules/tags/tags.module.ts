import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProjectsModule } from '../projects/projects.module';
import { TaskEntity } from '../tasks/entities/task.entity';
import { TagEntity } from './entities/tag.entity';
import { TaskTagEntity } from './entities/task-tag.entity';
import { TagsService } from './tags.service';

@Module({
  imports: [TypeOrmModule.forFeature([TagEntity, TaskTagEntity, TaskEntity]), ProjectsModule],
  providers: [TagsService],
  exports: [TagsService],
})
export class TagsModule {}
