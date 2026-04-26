import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { JwtUser } from 'src/common/types/jwt-user';
import { ProjectAccessService } from '../projects/project-access.service';
import { CreateTimesheetDto } from './dto/create-timesheet.dto';
import { SubmitWeekDto } from './dto/submit-week.dto';
import { TimesheetEntity } from './entities/timesheet.entity';

export type TimesheetDayRow = {
  workDate: string;
  dayLabel: string;
  units: number | null;
  hours: number | null;
  isValidated: boolean;
};

export type WeekTimesheetView = {
  weekStart: string;
  projectId: string;
  days: TimesheetDayRow[];
  totalUnits: number;
  totalHours: number;
  missingDays: number;
  isComplete: boolean;
  /** Lignes brutes (apres dedupe par date) pour audit */
  storedEntries: number;
};

@Injectable()
export class TimesheetsService {
  constructor(
    @InjectRepository(TimesheetEntity)
    private readonly repository: Repository<TimesheetEntity>,
    private readonly access: ProjectAccessService,
  ) {}

  /** Lun–Ven pour la semaine dont `weekStart` est le lundi (YYYY-MM-DD). */
  private mondayToFridayDates(weekStart: string): string[] {
    const base = weekStart.slice(0, 10);
    const [y, m, d] = base.split('-').map(Number);
    if (!y || !m || !d) throw new BadRequestException('weekStart invalide');
    const out: string[] = [];
    for (let i = 0; i < 5; i++) {
      const dt = new Date(Date.UTC(y, m - 1, d + i));
      out.push(dt.toISOString().slice(0, 10));
    }
    return out;
  }

  private frDayLabel(iso: string): string {
    const d = new Date(`${iso}T12:00:00Z`);
    return d.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short' });
  }

  private assertWeekEntriesMatch(weekStart: string, entries: SubmitWeekDto['entries']): void {
    const expected = new Set(this.mondayToFridayDates(weekStart));
    const got = new Set(entries.map((e) => e.workDate.slice(0, 10)));
    if (got.size !== 5 || [...got].some((d) => !expected.has(d))) {
      throw new BadRequestException('La semaine doit contenir exactement 5 jours ouvrables (lun-ven) pour cette date de debut.');
    }
  }

  async create(payload: CreateTimesheetDto, user: JwtUser): Promise<TimesheetEntity> {
    await this.access.assertCanAccessProject(user, payload.projectId);
    const item = this.repository.create({
      userId: payload.userId,
      projectId: payload.projectId,
      workDate: payload.workDate,
      weekStart: payload.weekStart,
      units: payload.units,
      hours: payload.units * 8,
    });
    return this.repository.save(item);
  }

  findAll(userId?: string): Promise<TimesheetEntity[]> {
    return this.repository.find({ where: userId ? { userId } : {}, order: { workDate: 'DESC' } });
  }

  async submitWeek(payload: SubmitWeekDto, user: JwtUser): Promise<{ inserted: number; validated: boolean }> {
    await this.access.assertCanAccessProject(user, payload.projectId);
    this.assertWeekEntriesMatch(payload.weekStart, payload.entries);
    await this.repository.manager.transaction(async (manager) => {
      await manager.delete(TimesheetEntity, {
        userId: payload.userId,
        weekStart: payload.weekStart,
        projectId: payload.projectId,
      });
      const rows = payload.entries.map((entry) =>
        manager.create(TimesheetEntity, {
          userId: payload.userId,
          projectId: payload.projectId,
          weekStart: payload.weekStart,
          workDate: entry.workDate.slice(0, 10),
          units: entry.units,
          hours: entry.units * 8,
          isValidated: true,
        }),
      );
      await manager.save(TimesheetEntity, rows);
    });
    return { inserted: payload.entries.length, validated: true };
  }

  /** Vue agregee de la semaine pour un utilisateur et un projet (grille + totaux). */
  async getWeekTimesheet(
    userId: string,
    weekStart: string,
    projectId: string,
    accessor: JwtUser,
  ): Promise<WeekTimesheetView> {
    await this.access.assertCanAccessProject(accessor, projectId);
    const expectedDates = this.mondayToFridayDates(weekStart);
    const rows = await this.repository.find({
      where: { userId, weekStart: weekStart.slice(0, 10), projectId },
    });
    rows.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    const byDate = new Map<string, TimesheetEntity>();
    for (const r of rows) {
      const key = r.workDate.slice(0, 10);
      if (!byDate.has(key)) byDate.set(key, r);
    }
    const days: TimesheetDayRow[] = expectedDates.map((workDate) => {
      const row = byDate.get(workDate);
      return {
        workDate,
        dayLabel: this.frDayLabel(workDate),
        units: row ? row.units : null,
        hours: row ? row.hours : null,
        isValidated: row?.isValidated ?? false,
      };
    });
    const totalUnits = days.reduce((s, d) => s + (d.units ?? 0), 0);
    const totalHours = days.reduce((s, d) => s + (d.hours ?? 0), 0);
    const missingDays = days.filter((d) => d.units === null).length;
    return {
      weekStart: weekStart.slice(0, 10),
      projectId,
      days,
      totalUnits,
      totalHours,
      missingDays,
      isComplete: missingDays === 0,
      storedEntries: byDate.size,
    };
  }

  /** Alias historique : meme payload que getWeekTimesheet. */
  async weekSummary(
    userId: string,
    weekStart: string,
    projectId: string,
    accessor: JwtUser,
  ): Promise<WeekTimesheetView> {
    return this.getWeekTimesheet(userId, weekStart, projectId, accessor);
  }

  async reminders(userId: string, weekStart: string, projectId: string, accessor: JwtUser) {
    const summary = await this.getWeekTimesheet(userId, weekStart, projectId, accessor);
    const shouldRemind = !summary.isComplete;
    const message = shouldRemind
      ? `Rappel : ${summary.missingDays} jour(s) non saisi(s) sur cette semaine pour ce projet. Pensez a valider votre feuille.`
      : 'Semaine complete pour ce projet : aucun rappel.';
    return { shouldRemind, message, summary };
  }

  /** Agregation charge / heures pour pilotage (tous utilisateurs, une semaine). */
  async aggregateWeek(weekStart: string) {
    const ws = weekStart.slice(0, 10);
    const rows = await this.repository.find({ where: { weekStart: ws } });
    const byUser = new Map<string, { hours: number; units: number; dates: Set<string> }>();
    for (const r of rows) {
      const cur = byUser.get(r.userId) ?? { hours: 0, units: 0, dates: new Set<string>() };
      cur.hours += r.hours;
      cur.units += r.units;
      cur.dates.add(r.workDate.slice(0, 10));
      byUser.set(r.userId, cur);
    }
    return {
      weekStart: ws,
      totalHours: rows.reduce((s, r) => s + r.hours, 0),
      totalUnits: rows.reduce((s, r) => s + r.units, 0),
      entryRows: rows.length,
      byUser: [...byUser.entries()].map(([userId, v]) => ({
        userId,
        hours: v.hours,
        units: v.units,
        daysWithEntries: v.dates.size,
      })),
    };
  }
}
