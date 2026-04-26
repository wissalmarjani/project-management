import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { Roles } from 'src/common/decorators/roles.decorator';
import { Role } from 'src/common/enums/role.enum';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateTimesheetDto } from './dto/create-timesheet.dto';
import { SubmitWeekDto } from './dto/submit-week.dto';
import { TimesheetsService } from './timesheets.service';

type JwtUser = { id: string; email: string; role: Role; fullName: string };

@Controller('timesheets')
@UseGuards(JwtAuthGuard, RolesGuard)
export class TimesheetsController {
  constructor(private readonly service: TimesheetsService) {}

  private resolveUserId(req: Request & { user: JwtUser }, requestedUserId?: string): string {
    const { id, role } = req.user;
    if (role === Role.Admin || role === Role.Manager) {
      return requestedUserId ?? id;
    }
    if (requestedUserId && requestedUserId !== id) {
      throw new ForbiddenException('Acces refuse : vous ne pouvez pas acceder aux temps d’un autre utilisateur.');
    }
    return id;
  }

  private requireProjectId(projectId?: string): string {
    if (!projectId || projectId.trim() === '') {
      throw new BadRequestException('Le parametre projectId est obligatoire pour la feuille de temps hebdomadaire.');
    }
    return projectId;
  }

  @Post()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  create(@Body() payload: CreateTimesheetDto, @Req() req: Request & { user: JwtUser }) {
    return this.service.create(payload, req.user);
  }

  @Post('submit-week')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  submitWeek(@Req() req: Request & { user: JwtUser }, @Body() payload: SubmitWeekDto) {
    const userId = this.resolveUserId(req, payload.userId);
    return this.service.submitWeek({ ...payload, userId }, req.user);
  }

  @Get()
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  findAll(@Req() req: Request & { user: JwtUser }, @Query('userId') userId?: string) {
    const uid = this.resolveUserId(req, userId);
    return this.service.findAll(uid);
  }

  /** Feuille hebdo agregee (grille jours + totaux) — utilisez ce endpoint en priorite. */
  @Get('week')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  week(
    @Req() req: Request & { user: JwtUser },
    @Query('userId') queryUserId: string | undefined,
    @Query('weekStart') weekStart: string,
    @Query('projectId') projectId: string | undefined,
  ) {
    const userId = this.resolveUserId(req, queryUserId);
    return this.service.getWeekTimesheet(userId, weekStart, this.requireProjectId(projectId), req.user);
  }

  @Get('summary')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  summary(
    @Req() req: Request & { user: JwtUser },
    @Query('userId') queryUserId: string | undefined,
    @Query('weekStart') weekStart: string,
    @Query('projectId') projectId: string | undefined,
  ) {
    const userId = this.resolveUserId(req, queryUserId);
    return this.service.weekSummary(userId, weekStart, this.requireProjectId(projectId), req.user);
  }

  @Get('reminder')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet, Role.Collaborateur)
  reminder(
    @Req() req: Request & { user: JwtUser },
    @Query('userId') queryUserId: string | undefined,
    @Query('weekStart') weekStart: string,
    @Query('projectId') projectId: string | undefined,
  ) {
    const userId = this.resolveUserId(req, queryUserId);
    return this.service.reminders(userId, weekStart, this.requireProjectId(projectId), req.user);
  }

  /** Agregation semaine : heures / unites par utilisateur (pilotage). */
  @Get('aggregate-week')
  @Roles(Role.Admin, Role.Manager, Role.ChefProjet)
  aggregateWeek(@Query('weekStart') weekStart: string) {
    if (!weekStart) throw new BadRequestException('weekStart requis');
    return this.service.aggregateWeek(weekStart);
  }
}
