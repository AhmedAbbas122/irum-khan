export interface WorkingHourRow {
  dayOfWeek: number;
  dayLabel: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  slotIntervalMinutes: number;
}

export interface BlockedDateRow {
  id: number;
  blockedDate: string;
  reason: string;
  allDay: boolean;
  startTime: string | null;
  endTime: string | null;
  staffId: number | null;
}

export interface ExistingBookingSlot {
  id: number;
  branchId?: 'g10' | 'f6';
  staffId: number | null;
  startTime: string;
  endTime: string;
  status: string;
}

export interface StaffRow {
  id: number;
  name: string;
  active: boolean;
}

export interface ComputedSlot {
  time: string;
  endTime: string;
  available: boolean;
}

export function timeToMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  if (parts.length !== 2) return -1;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isInteger(h) || !Number.isInteger(m)) return -1;
  if (h < 0 || h > 23 || m < 0 || m > 59) return -1;
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(hhmm: string): string {
  const mins = timeToMinutes(hhmm);
  if (mins < 0) return hhmm;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function intervalsOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function isValidDateStr(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function getDayOfWeekFromDateStr(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function computeAvailableSlots(params: {
  date: string;
  branchId?: 'g10' | 'f6';
  durationMinutes: number;
  staffId: number | null;
  workingHour: WorkingHourRow | undefined;
  blockedDatesForDay: BlockedDateRow[];
  bookingsForDay: ExistingBookingSlot[];
  activeStaff: StaffRow[];
  excludeBookingId?: number;
  now?: Date;
}): {
  isOpen: boolean;
  reason: string | null;
  slots: ComputedSlot[];
} {
  const {
    date,
    branchId,
    durationMinutes,
    staffId,
    workingHour,
    blockedDatesForDay,
    bookingsForDay,
    activeStaff,
    excludeBookingId,
    now = new Date(),
  } = params;

  if (!isValidDateStr(date)) {
    return { isOpen: false, reason: 'Invalid date selected.', slots: [] };
  }

  // Compare against Pakistan Standard Time (UTC+5) or local salon calendar date
  const salonNow = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const todayStr = salonNow.toISOString().slice(0, 10);
  if (date < todayStr) {
    return {
      isOpen: false,
      reason: 'Please select today or an upcoming date.',
      slots: [],
    };
  }

  if (!workingHour || !workingHour.isOpen) {
    return {
      isOpen: false,
      reason: 'The salon is closed on this day of the week.',
      slots: [],
    };
  }

  const salonAllDayBlock = blockedDatesForDay.find(
    (b) => b.allDay && b.staffId === null,
  );
  if (salonAllDayBlock) {
    return {
      isOpen: false,
      reason: salonAllDayBlock.reason || 'Salon closed on this date.',
      slots: [],
    };
  }

  if (staffId !== null) {
    const staffAllDayBlock = blockedDatesForDay.find(
      (b) => b.allDay && b.staffId === staffId,
    );
    if (staffAllDayBlock) {
      return {
        isOpen: false,
        reason:
          staffAllDayBlock.reason ||
          'Selected specialist is unavailable on this date.',
        slots: [],
      };
    }
  }

  const openMins = timeToMinutes(workingHour.openTime);
  const closeMins = timeToMinutes(workingHour.closeTime);
  const interval = Math.max(15, workingHour.slotIntervalMinutes || 30);

  if (openMins < 0 || closeMins <= openMins) {
    return {
      isOpen: false,
      reason: 'Working hours are not configured for this day.',
      slots: [],
    };
  }

  const currentMinsToday =
    date === todayStr
      ? salonNow.getUTCHours() * 60 + salonNow.getUTCMinutes() + 30
      : -1;

  const activeBookings = bookingsForDay.filter((b) => {
    if (b.id === excludeBookingId) return false;
    if (b.status === 'cancelled' || b.status === 'rejected') return false;
    if (branchId) {
      const slotBranch = b.branchId || 'g10';
      if (slotBranch !== branchId) return false;
    }
    return true;
  });

  const slots: ComputedSlot[] = [];

  for (
    let start = openMins;
    start + durationMinutes <= closeMins;
    start += interval
  ) {
    const end = start + durationMinutes;
    const startStr = minutesToTime(start);
    const endStr = minutesToTime(end);

    if (currentMinsToday >= 0 && start < currentMinsToday) {
      continue;
    }

    // Check salon-wide partial block
    const salonPartialBlocked = blockedDatesForDay.some((b) => {
      if (b.allDay || b.staffId !== null || !b.startTime || !b.endTime) {
        return false;
      }
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime);
      return intervalsOverlap(start, end, bStart, bEnd);
    });

    if (salonPartialBlocked) {
      slots.push({ time: startStr, endTime: endStr, available: false });
      continue;
    }

    let isAvailable = true;

    if (staffId !== null) {
      // Specific specialist selected: check specialist blocks + specialist bookings
      const staffBlocked = blockedDatesForDay.some((b) => {
        if (b.staffId !== staffId) return false;
        if (b.allDay) return true;
        if (!b.startTime || !b.endTime) return false;
        return intervalsOverlap(
          start,
          end,
          timeToMinutes(b.startTime),
          timeToMinutes(b.endTime),
        );
      });

      const staffBooked = activeBookings.some((b) => {
        if (b.staffId !== staffId && b.staffId !== null) return false;
        return intervalsOverlap(
          start,
          end,
          timeToMinutes(b.startTime),
          timeToMinutes(b.endTime),
        );
      });

      isAvailable = !staffBlocked && !staffBooked;
    } else if (activeStaff.length > 0) {
      // "Next available specialist": available if at least one active specialist is free
      const anyFree = activeStaff.some((member) => {
        const memberBlocked = blockedDatesForDay.some((b) => {
          if (b.staffId !== member.id) return false;
          if (b.allDay) return true;
          if (!b.startTime || !b.endTime) return false;
          return intervalsOverlap(
            start,
            end,
            timeToMinutes(b.startTime),
            timeToMinutes(b.endTime),
          );
        });
        if (memberBlocked) return false;

        const memberBooked = activeBookings.some((b) => {
          if (b.staffId !== member.id) return false;
          return intervalsOverlap(
            start,
            end,
            timeToMinutes(b.startTime),
            timeToMinutes(b.endTime),
          );
        });
        return !memberBooked;
      });
      // Also account for unassigned bookings when no specific specialist was chosen
      const unassignedCount = activeBookings.filter((b) => {
        if (b.staffId !== null) return false;
        return intervalsOverlap(
          start,
          end,
          timeToMinutes(b.startTime),
          timeToMinutes(b.endTime),
        );
      }).length;
      const freeCount = activeStaff.filter((member) => {
        const memberBlocked = blockedDatesForDay.some(
          (b) =>
            b.staffId === member.id &&
            (b.allDay ||
              (b.startTime &&
                b.endTime &&
                intervalsOverlap(
                  start,
                  end,
                  timeToMinutes(b.startTime),
                  timeToMinutes(b.endTime),
                ))),
        );
        const memberBooked = activeBookings.some(
          (b) =>
            b.staffId === member.id &&
            intervalsOverlap(
              start,
              end,
              timeToMinutes(b.startTime),
              timeToMinutes(b.endTime),
            ),
        );
        return !memberBlocked && !memberBooked;
      }).length;
      isAvailable = anyFree && freeCount > unassignedCount;
    } else {
      // No individual staff members listed yet: strict single-stream overlap check
      const overlapping = activeBookings.some((b) =>
        intervalsOverlap(
          start,
          end,
          timeToMinutes(b.startTime),
          timeToMinutes(b.endTime),
        ),
      );
      isAvailable = !overlapping;
    }

    slots.push({ time: startStr, endTime: endStr, available: isAvailable });
  }

  return { isOpen: true, reason: null, slots };
}

export function generateBookingReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `IKS-${datePart}-${suffix}`;
}

export function buildIcsContent(params: {
  bookingRef: string;
  salonName: string;
  address: string;
  serviceName: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
}): string {
  const cleanDate = params.appointmentDate.replace(/-/g, '');
  const startFormatted = `${cleanDate}T${params.startTime.replace(':', '')}00`;
  const endFormatted = `${cleanDate}T${params.endTime.replace(':', '')}00`;
  const uid = `${params.bookingRef}@irumkhansalon.local`;
  const stamp =
    new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Irum Khan Salon & Academy//Booking//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${startFormatted}`,
    `DTEND:${endFormatted}`,
    `SUMMARY:${params.serviceName} — ${params.salonName}`,
    `DESCRIPTION:Booking Reference: ${params.bookingRef}`,
    `LOCATION:${params.address}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildWhatsAppConfirmationUrl(params: {
  phoneWhatsapp: string;
  bookingRef: string;
  branchName?: string;
  serviceName: string;
  appointmentDate: string;
  startTime: string;
  customerName: string;
}): string {
  const digits = params.phoneWhatsapp.replace(/[^0-9]/g, '');
  const message = [
    `Hi, I would like to book at ${params.branchName || 'Irum Khan Salon & Academy'}.`,
    `Reference: ${params.bookingRef}`,
    `Name: ${params.customerName}`,
    `Service: ${params.serviceName}`,
    `Date: ${params.appointmentDate}`,
    `Time: ${formatTime12h(params.startTime)}`,
  ].join('\n');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
