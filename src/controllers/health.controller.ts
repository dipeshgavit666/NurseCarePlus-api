import { Request, Response } from "express";
import HealthLog from "../models/HealthLog";
import { notificationService } from "../services/notification.service";

const SAFE_RANGES = {
  bp_systolic:  { min: 90,  max: 140 },
  bp_diastolic: { min: 60,  max: 90  },
  pulse:        { min: 60,  max: 100 },
  bloodSugar:   { min: 70,  max: 180 },
};

function checkAlerts(log: any): string[] {
  const alerts: string[] = [];
  if (log.bp) {
    if (log.bp.systolic  > SAFE_RANGES.bp_systolic.max  || log.bp.systolic  < SAFE_RANGES.bp_systolic.min)
      alerts.push(`Systolic BP ${log.bp.systolic} mmHg is out of range`);
    if (log.bp.diastolic > SAFE_RANGES.bp_diastolic.max || log.bp.diastolic < SAFE_RANGES.bp_diastolic.min)
      alerts.push(`Diastolic BP ${log.bp.diastolic} mmHg is out of range`);
  }
  if (log.pulse && (log.pulse > SAFE_RANGES.pulse.max || log.pulse < SAFE_RANGES.pulse.min))
    alerts.push(`Pulse ${log.pulse} bpm is out of range`);
  if (log.bloodSugar && (log.bloodSugar > SAFE_RANGES.bloodSugar.max || log.bloodSugar < SAFE_RANGES.bloodSugar.min))
    alerts.push(`Blood sugar ${log.bloodSugar} mg/dL is out of range`);
  return alerts;
}

export async function logHealth(req: Request, res: Response) {
  const { patientId } = req.body;

  // Upsert: one log per patient per day
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const log = await HealthLog.findOneAndUpdate(
    { patientId, date: { $gte: today } },
    { ...req.body, date: new Date() },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const alerts = checkAlerts(log);
  if (alerts.length > 0) {
    // Fire and forget — don't block the response
    notificationService.sendHealthAlert(patientId, alerts).catch(console.error);
  }

  res.status(201).json({ log, alerts });
}

export async function getHealthLogs(req: Request, res: Response) {
  const days = parseInt(req.query.days as string) || 30;
  const since = new Date();
  since.setDate(since.getDate() - days);

  const logs = await HealthLog.find({
    patientId: req.params.patientId,
    date: { $gte: since },
  }).sort({ date: 1 });

  res.json({ logs });
}

export async function getTodayLog(req: Request, res: Response) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const log = await HealthLog.findOne({
    patientId: req.params.patientId,
    date: { $gte: today },
  });

  res.json({ log: log || null });
}

export async function getHealthSummary(req: Request, res: Response) {
  const { patientId } = req.params;

  const last7 = new Date();
  last7.setDate(last7.getDate() - 7);

  const logs = await HealthLog.find({ patientId, date: { $gte: last7 } }).sort({ date: -1 });

  if (!logs.length) return res.json({ summary: null });

  // Averages
  const bpLogs = logs.filter(l => l.bp);
  const avgSystolic  = bpLogs.length ? Math.round(bpLogs.reduce((s, l) => s + l.bp!.systolic,  0) / bpLogs.length) : null;
  const avgDiastolic = bpLogs.length ? Math.round(bpLogs.reduce((s, l) => s + l.bp!.diastolic, 0) / bpLogs.length) : null;

  const pulseLogs = logs.filter(l => l.pulse);
  const avgPulse = pulseLogs.length ? Math.round(pulseLogs.reduce((s, l) => s + l.pulse!, 0) / pulseLogs.length) : null;

  const sugarLogs = logs.filter(l => l.bloodSugar);
  const avgSugar = sugarLogs.length ? Math.round(sugarLogs.reduce((s, l) => s + l.bloodSugar!, 0) / sugarLogs.length) : null;

  res.json({
    summary: {
      days: logs.length,
      avgBP: avgSystolic ? `${avgSystolic}/${avgDiastolic}` : null,
      avgPulse,
      avgBloodSugar: avgSugar,
      latestLog: logs[0],
    },
  });
}
