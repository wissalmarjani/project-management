import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLogEntity } from './entities/audit-log.entity';

@Injectable()
export class AuditLogService {
  constructor(
    @InjectRepository(AuditLogEntity)
    private readonly repo: Repository<AuditLogEntity>,
  ) {}

  async log(params: {
    projectId: string | null;
    entityType: string;
    entityId: string;
    action: string;
    summary: string;
    payload: Record<string, unknown>;
    actorUserId: string;
  }): Promise<void> {
    await this.repo.save(
      this.repo.create({
        projectId: params.projectId,
        entityType: params.entityType,
        entityId: params.entityId,
        action: params.action,
        summary: params.summary,
        payloadJson: JSON.stringify(params.payload ?? {}),
        actorUserId: params.actorUserId,
      }),
    );
  }

  async listForEntity(entityType: string, entityId: string, limit = 50) {
    return this.repo.find({
      where: { entityType, entityId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  async listForProject(projectId: string, limit = 100) {
    return this.repo.find({
      where: { projectId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }
}
