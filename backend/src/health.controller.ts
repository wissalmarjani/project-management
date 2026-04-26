import { Controller, Get } from '@nestjs/common';

/** Santé publique (sans JWT) — utile pour vérifier que l’API répond. */
@Controller('health')
export class HealthController {
  @Get()
  ping() {
    return { ok: true, service: 'si-project-management-api' };
  }
}
