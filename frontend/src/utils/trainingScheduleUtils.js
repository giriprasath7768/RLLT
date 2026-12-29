export const WEEKDAY_OPTIONS = [
    { id: 1, short: 'Mon', full: 'Monday', initial: 'M' },
    { id: 2, short: 'Tue', full: 'Tuesday', initial: 'T' },
    { id: 3, short: 'Wed', full: 'Wednesday', initial: 'W' },
    { id: 4, short: 'Thu', full: 'Thursday', initial: 'T' },
    { id: 5, short: 'Fri', full: 'Friday', initial: 'F' },
    { id: 6, short: 'Sat', full: 'Saturday', initial: 'S' },
    { id: 0, short: 'Sun', full: 'Sunday', initial: 'S' }
];

export const DEFAULT_WEEKDAY_PRESETS = {
    1: [1],
    2: [1, 4],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
    5: [1, 2, 3, 4, 5],
    6: [1, 2, 3, 4, 5, 6],
    7: [1, 2, 3, 4, 5, 6, 0]
};

export const formatIsoDate = (dateObj) => {
    const d = dateObj instanceof Date && !isNaN(dateObj) ? dateObj : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

export const generateScheduledDates = (startDateObj, selectedWeekdayIds, totalDaysCount) => {
    const base = startDateObj instanceof Date && !isNaN(startDateObj) ? startDateObj : new Date();
    const cleanBase = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    const allowedSet = new Set(
        Array.isArray(selectedWeekdayIds) && selectedWeekdayIds.length > 0
            ? selectedWeekdayIds.map(Number)
            : [1, 2, 3, 4, 5]
    );
    const dates = [];
    const cursor = new Date(cleanBase);
    let safety = 0;
    const maxSteps = Math.max(totalDaysCount * 8, 36600);
    while (dates.length < totalDaysCount && safety < maxSteps) {
        if (allowedSet.has(cursor.getDay())) {
            dates.push(new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()));
        }
        cursor.setDate(cursor.getDate() + 1);
        safety++;
    }
    return dates;
};

export const getOrderedWeekdays = (ids) =>
    WEEKDAY_OPTIONS.map(w => w.id).filter(id => ids.includes(id));
