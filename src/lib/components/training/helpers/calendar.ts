import { getParisDateKey, getParisDateParts, getParisMidnightUtcFromParts } from '@davincibot/lib';

export const weekdays: string[] = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

export interface CalendarSlotLike {
	start: Date | string;
	on_site_seats?: number | null;
	on_site_remaining?: number | null;
	remote_seats?: number | null;
	remote_remaining?: number | null;
	/** formation#47 — places communes : les deux modalités sont proposées. */
	shared_seats?: number | null;
}

export function toDateKey(date: Date) {
	return getParisDateKey(date);
}

// Shifts by calendar days in Paris time and returns Paris midnight. Adding N * 24h in
// milliseconds is wrong across DST changes (a day lasts 23h or 25h).
export function addParisDays(date: Date, days: number) {
	const parts = getParisDateParts(date);
	if (!parts) {
		return new Date(NaN);
	}
	const shiftedUtc = new Date(Date.UTC(parts.year, parts.month - 1, parts.day + days));
	return (
		getParisMidnightUtcFromParts({
			year: shiftedUtc.getUTCFullYear(),
			month: shiftedUtc.getUTCMonth() + 1,
			day: shiftedUtc.getUTCDate()
		}) ?? new Date(NaN)
	);
}

export function getWeekStart(date: Date) {
	const parts = getParisDateParts(date);
	if (!parts) {
		return new Date(NaN);
	}
	const dayIndex = (new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay() + 6) % 7;
	return addParisDays(date, -dayIndex);
}

export function getWeekNumber(date: Date) {
	const parts = getParisDateParts(date);
	if (!parts) {
		return NaN;
	}
	const target = new Date(Date.UTC(parts.year, parts.month - 1, parts.day));
	const dayNr = (target.getUTCDay() + 6) % 7;
	target.setUTCDate(target.getUTCDate() - dayNr + 3);
	const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
	const diff = target.getTime() - firstThursday.getTime();
	return 1 + Math.round(diff / (7 * 24 * 60 * 60 * 1000));
}

export function getCalendarDays(weekStart: Date) {
	return Array.from({ length: 6 }, (_, index) => {
		const date = addParisDays(weekStart, index);
		const key = toDateKey(date);
		return {
			date,
			key,
			isToday: key === toDateKey(new Date())
		};
	});
}

/**
 * Une modalité est proposée dès que sa capacité, ou la capacité commune, est
 * renseignée : à zéro elle est complète, seule une valeur nulle la ferme.
 */
function offersFormat(...capacities: (number | null | undefined)[]) {
	return capacities.some((capacity) => capacity !== null && capacity !== undefined);
}

export function isInPersonSlot(slot: CalendarSlotLike) {
	return offersFormat(slot.shared_seats, slot.on_site_seats, slot.on_site_remaining);
}

export function isOnlineSlot(slot: CalendarSlotLike) {
	return offersFormat(slot.shared_seats, slot.remote_seats, slot.remote_remaining);
}

export function filterSlotsByFormat<T extends CalendarSlotLike>(
	slots: T[],
	filters: { inPerson: boolean; online: boolean }
) {
	const filterByFormat = filters.inPerson || filters.online;
	return slots.filter((slot) => {
		const matchesFormat =
			!filterByFormat ||
			(filters.inPerson && isInPersonSlot(slot)) ||
			(filters.online && isOnlineSlot(slot));
		return matchesFormat;
	});
}

export function groupSlotsByDay<T extends CalendarSlotLike>(slots: T[]) {
	const map = new Map<string, T[]>();
	for (const slot of slots) {
		const date = new Date(slot.start);
		if (Number.isNaN(date.getTime())) {
			continue;
		}
		const key = toDateKey(date);
		const existing = map.get(key) ?? [];
		existing.push(slot);
		map.set(key, existing);
	}
	return map;
}
