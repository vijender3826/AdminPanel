"use client";

export type AttendanceRecordLite = {
  _id: string;
  visitDate: string;
  status: string;
  recordCode?: string;
  summary?: {
    totalVisits?: number;
    completedVisits?: number;
    openVisits?: number;
    totalDurationMinutes?: number;
  };
  beatPlan?: {
    _id?: string;
    name?: string;
  } | null;
};

export type VisitRecordLite = {
  _id: string;
  attendanceId?: string;
  visitDate?: string;
  checkInTime?: string;
  checkOutTime?: string;
  visitStatus?: string;
  visitOutcome?: string | null;
  visitDurationMinutes?: number;
  dealer?: {
    _id?: string;
    name?: string;
    code?: string;
  };
  beatPlan?: {
    _id?: string | null;
    name?: string;
  };
};

export type VisitSparklinePoint = {
  date: string;
  completed: number;
  totalVisits: number;
};
