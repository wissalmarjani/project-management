import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module';
import { UserEntity } from '../users/entities/user.entity';
import { AutomationRuleEntity } from './entities/automation-rule.entity';
import { AutomationEngineService } from './automation-engine.service';

@Module({
  imports: [TypeOrmModule.forFeature([AutomationRuleEntity, UserEntity]), NotificationsModule],
  providers: [AutomationEngineService],
  exports: [AutomationEngineService],
})
export class AutomationModule {}
