import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationEntity } from './entities/notification.entity';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectRepository(NotificationEntity)
    private readonly repository: Repository<NotificationEntity>,
  ) {}

  create(payload: CreateNotificationDto): Promise<NotificationEntity> {
    const item = this.repository.create(payload as Partial<NotificationEntity>);
    return this.repository.save(item);
  }

  findAll(): Promise<NotificationEntity[]> {
    return this.repository.find({ order: { createdAt: 'DESC' } });
  }
}
