// NSE/BSE market-hours awareness. 9:15-15:30 IST, Mon-Fri, minus holidays.
const HOLIDAYS = new Set(['2026-01-26', '2026-03-10', '2026-03-17', '2026-04-14', '2026-04-18', '2026-05-01', '2026-08-15', '2026-10-02', '2026-10-20', '2026-11-10', '2026-12-25']);

function istNow() {
  return new Date(Date.now() + (5.5 * 60 - new Date().getTimezoneOffset()) * 60000);
}

function status() {
  const now = istNow();
  const day = now.getDay();
  const hhmm = now.getHours() * 60 + now.getMinutes();
  const dateStr = now.toISOString().slice(0, 10);
  const isHoliday = HOLIDAYS.has(dateStr);
  const isWeekday = day >= 1 && day <= 5;
  const open = isWeekday && !isHoliday && hhmm >= 555 && hhmm <= 930; // 9:15 - 15:30
  const preOpen = isWeekday && !isHoliday && hhmm >= 540 && hhmm < 555; // 9:00-9:15
  return {
    open, preOpen,
    session: open ? 'OPEN' : preOpen ? 'PRE-OPEN' : 'CLOSED',
    reason: !isWeekday ? 'Weekend' : isHoliday ? 'Market holiday' : open ? 'Normal trading session' : hhmm < 540 ? 'Opens 9:15 AM IST' : 'Closed at 3:30 PM IST',
    istTime: now.toTimeString().slice(0, 5),
    nextOpen: open ? null : 'Next trading day 9:15 AM IST'
  };
}

module.exports = { status };