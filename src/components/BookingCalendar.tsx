import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { BlockedDate, WorkingHour } from '../types';

interface BookingCalendarProps {
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  workingHours: WorkingHour[];
  blockedDates: BlockedDate[];
  selectedStaffId: number | null;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function BookingCalendar({
  selectedDate,
  onSelectDate,
  workingHours,
  blockedDates,
  selectedStaffId,
}: BookingCalendarProps) {
  const today = useMemo(() => {
    const now = new Date();
    const pk = new Date(now.getTime() + 5 * 60 * 60 * 1000);
    return pk.toISOString().slice(0, 10);
  }, []);

  const initialAnchor = useMemo(() => {
    const base = selectedDate || today;
    const [y, m] = base.split('-').map(Number);
    return { year: y, month: m - 1 };
  }, [selectedDate, today]);

  const [viewYear, setViewYear] = useState(initialAnchor.year);
  const [viewMonth, setViewMonth] = useState(initialAnchor.month);

  const openDaysSet = useMemo(() => {
    const set = new Set<number>();
    workingHours.forEach((h) => {
      if (h.isOpen) set.add(h.dayOfWeek);
    });
    return set;
  }, [workingHours]);

  const blockedAllDayMap = useMemo(() => {
    const map = new Map<string, string>();
    blockedDates.forEach((b) => {
      if (
        b.allDay &&
        (b.staffId === null ||
          (selectedStaffId !== null && b.staffId === selectedStaffId))
      ) {
        map.set(b.blockedDate, b.reason);
      }
    });
    return map;
  }, [blockedDates, selectedStaffId]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate();
    const cells: Array<{
      dateStr: string | null;
      dayNum: number | null;
      disabled: boolean;
      reason?: string;
    }> = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push({ dateStr: null, dayNum: null, disabled: true });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dow = new Date(Date.UTC(viewYear, viewMonth, d)).getUTCDay();
      const isPast = dateStr < today;
      const isClosedDay = workingHours.length > 0 && !openDaysSet.has(dow);
      const blockedReason = blockedAllDayMap.get(dateStr);
      const disabled = isPast || isClosedDay || Boolean(blockedReason);

      cells.push({
        dateStr,
        dayNum: d,
        disabled,
        reason: blockedReason || (isClosedDay ? 'Salon closed' : undefined),
      });
    }

    return cells;
  }, [viewYear, viewMonth, today, workingHours.length, openDaysSet, blockedAllDayMap]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="bg-white border border-[#171513]/12 p-5 sm:p-6">
      <div className="flex items-center justify-between mb-5">
        <button
          type="button"
          onClick={goPrevMonth}
          aria-label="Previous month"
          className="liquid-glass-light liquid-hover rounded-xl w-10 h-10 flex items-center justify-center border border-[#171513]/10 text-[#171513]"
        >
          <ChevronLeft className="w-4 h-4 relative z-10" />
        </button>
        <p className="font-serif-editorial text-xl tracking-wide text-[#171513]">
          {MONTHS[viewMonth]} {viewYear}
        </p>
        <button
          type="button"
          onClick={goNextMonth}
          aria-label="Next month"
          className="liquid-glass-light liquid-hover rounded-xl w-10 h-10 flex items-center justify-center border border-[#171513]/10 text-[#171513]"
        >
          <ChevronRight className="w-4 h-4 relative z-10" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center mb-2">
        {WEEKDAYS.map((day) => (
          <div
            key={day}
            className="text-[11px] tracking-[0.14em] uppercase text-[#A99586] py-1.5"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {calendarCells.map((cell, idx) => {
          if (!cell.dateStr || cell.dayNum === null) {
            return <div key={`empty-${idx}`} className="h-11" />;
          }

          const isSelected = selectedDate === cell.dateStr;
          const isToday = cell.dateStr === today;

          return (
            <button
              key={cell.dateStr}
              type="button"
              disabled={cell.disabled}
              title={cell.reason}
              onClick={() => cell.dateStr && onSelectDate(cell.dateStr)}
              className={`btn-luxury h-11 text-sm tabular-nums flex flex-col items-center justify-center border ${
                isSelected
                  ? 'bg-[#9B322C] text-[#F5EFE8] border-[#9B322C] font-medium'
                  : cell.disabled
                    ? 'bg-[#F5EFE8]/50 text-[#A99586]/50 border-transparent cursor-not-allowed line-through'
                    : isToday
                      ? 'bg-[#F6E2E1]/60 text-[#171513] border-[#9B322C]/40 hover:border-[#9B322C]'
                      : 'bg-white text-[#171513] border-[#171513]/10 hover:border-[#171513]'
              }`}
            >
              <span>{cell.dayNum}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 pt-4 border-t border-[#171513]/10 flex flex-wrap items-center gap-5 text-xs text-[#A99586]">
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 bg-[#9B322C] inline-block" /> Selected
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 bg-[#F6E2E1] border border-[#9B322C]/40 inline-block" /> Today
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-3 h-3 bg-[#F5EFE8] border border-[#171513]/15 inline-block" /> Unavailable / Closed
        </span>
      </div>
    </div>
  );
}
