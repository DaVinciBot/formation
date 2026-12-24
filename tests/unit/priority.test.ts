import { describe, expect, it } from 'vitest';

import {
	priorityNotice,
	registrationClosedByPriority,
	registrationErrorMessage,
	waitlistLabel,
	type SlotPriority
} from '#lib/components/training/helpers/priority.js';

const base: SlotPriority = {
	slot_id: 1,
	priority_groups: ['COhoma', 'DaVinciBot'],
	release_at: '2026-11-19T13:00:00Z',
	released: false,
	my_group: null,
	waitlist_position: null
};

describe('groupes prioritaires (formation#52)', () => {
	it("annonce la liste d'attente et la date de libération hors groupe", () => {
		const notice = priorityNotice(base);
		expect(notice?.groups).toBe('COhoma, DaVinciBot');
		expect(notice?.title).toBe('Session prioritaire : COhoma, DaVinciBot');
		expect(notice?.message).toContain("liste d'attente");
		expect(notice?.message).toContain('jeudi 19 novembre');
		expect(notice?.message).toContain('14:00');
	});

	it('rassure un membre prioritaire', () => {
		expect(priorityNotice({ ...base, my_group: 'COhoma' })?.message).toContain(
			'groupe prioritaire COhoma'
		);
	});

	it('se tait sans groupe ou après la libération', () => {
		expect(priorityNotice(null)).toBeNull();
		expect(priorityNotice({ ...base, priority_groups: [] })).toBeNull();
		expect(priorityNotice({ ...base, released: true })).toBeNull();
	});

	it("donne la position en liste d'attente quand elle est connue", () => {
		expect(waitlistLabel(3)).toBe("Sur liste d'attente (position 3)");
		expect(waitlistLabel(null)).toBe("Sur liste d'attente");
	});
});

describe('session réservée (formation#45)', () => {
	const exclusive: SlotPriority = { ...base, exclusive: true };
	const closed =
		"Cette session est réservée à ces groupes : l'inscription n'est pas ouverte aux autres membres.";

	it("annonce les groupes et ferme l'inscription aux autres", () => {
		const notice = priorityNotice(exclusive);
		expect(notice?.title).toBe('Session réservée à : COhoma, DaVinciBot.');
		expect(notice?.message).toBe(closed);
		expect(registrationClosedByPriority(exclusive)).toBe(true);
	});

	it('laisse un membre des groupes s’inscrire', () => {
		const member = { ...exclusive, my_group: 'COhoma' };
		expect(priorityNotice(member)?.title).toBe('Session réservée à : COhoma, DaVinciBot.');
		expect(priorityNotice(member)?.message).toContain('groupe prioritaire COhoma');
		expect(registrationClosedByPriority(member)).toBe(false);
	});

	it("reste fermée même si l'indicateur de libération est levé", () => {
		expect(priorityNotice({ ...exclusive, released: true })?.message).toBe(closed);
	});

	it("n'a pas d'effet sans groupe ni sur une session prioritaire ordinaire", () => {
		expect(priorityNotice({ ...exclusive, priority_groups: [] })).toBeNull();
		expect(registrationClosedByPriority({ ...exclusive, priority_groups: [] })).toBe(false);
		expect(registrationClosedByPriority(base)).toBe(false);
		expect(registrationClosedByPriority(null)).toBe(false);
	});

	it('traduit le refus DVB24 de la base', () => {
		expect(registrationErrorMessage({ code: 'DVB24', message: 'session réservée' })).toBe(closed);
		expect(registrationErrorMessage({ code: 'P0001' })).toBe(
			"Impossible de finaliser l'inscription."
		);
		expect(registrationErrorMessage(new Error('réseau'))).toBe(
			"Impossible de finaliser l'inscription."
		);
	});
});
