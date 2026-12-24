// Groupes prioritaires d'une session (formation#52) : ce que la personne doit
// savoir avant et après son inscription.

export interface SlotPriority {
	slot_id: number;
	priority_groups: string[];
	release_at: string;
	released: boolean;
	my_group: string | null;
	waitlist_position: number | null;
	/**
	 * formation#45 — session réservée à ses groupes : jamais libérée, inscription
	 * refusée aux autres (DVB24). Absent sur une base sans la migration.
	 */
	exclusive?: boolean;
}

/** Message d'une session réservée pour qui n'est pas dans ses groupes (formation#45). */
export const EXCLUSIVE_CLOSED_MESSAGE =
	"Cette session est réservée à ces groupes : l'inscription n'est pas ouverte aux autres membres.";

/** Code renvoyé par la base quand une session réservée refuse l'inscription. */
export const EXCLUSIVE_ERROR_CODE = 'DVB24';

const releaseFormat = new Intl.DateTimeFormat('fr-FR', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	hour: '2-digit',
	minute: '2-digit',
	timeZone: 'Europe/Paris'
});

export interface PriorityNotice {
	/** Groupes de la session, à afficher tels quels. */
	groups: string;
	/** Titre de l'encadré : « Session prioritaire : … » ou « Session réservée à : … ». */
	title: string;
	/** Situation de la personne. */
	message: string;
}

const hasGroups = (priority: SlotPriority | null): priority is SlotPriority =>
	priority !== null && priority.priority_groups.length > 0;

/**
 * Vrai quand la session est réservée à des groupes dont la personne ne fait pas
 * partie : l'inscription ne lui est pas proposée (formation#45).
 */
export function registrationClosedByPriority(priority: SlotPriority | null): boolean {
	return hasGroups(priority) && priority.exclusive === true && !priority.my_group;
}

/**
 * Message de la modale. Rien quand la session n'a pas de groupe prioritaire,
 * ou que les places ont déjà été libérées : elle fonctionne alors comme les autres.
 */
export function priorityNotice(priority: SlotPriority | null): PriorityNotice | null {
	if (!hasGroups(priority) || (priority.released && priority.exclusive !== true)) {
		return null;
	}
	const groups = priority.priority_groups.join(', ');
	const memberMessage = priority.my_group
		? `Vous faites partie du groupe prioritaire ${priority.my_group} : vous êtes inscrit·e directement s'il reste des places.`
		: null;
	if (priority.exclusive === true) {
		// formation#45 — jamais libérée : pas de date de libération à annoncer.
		return {
			groups,
			title: `Session réservée à : ${groups}.`,
			message: memberMessage ?? EXCLUSIVE_CLOSED_MESSAGE
		};
	}
	const release = releaseFormat.format(new Date(priority.release_at));
	return {
		groups,
		title: `Session prioritaire : ${groups}`,
		message:
			memberMessage ??
			`Vous serez placé·e en liste d'attente. Les places restantes seront attribuées dans l'ordre d'inscription le ${release}.`
	};
}

/** Message d'un échec d'inscription : DVB24 (session réservée) a le sien. */
export function registrationErrorMessage(error: unknown): string {
	const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : null;
	return code === EXCLUSIVE_ERROR_CODE
		? EXCLUSIVE_CLOSED_MESSAGE
		: "Impossible de finaliser l'inscription.";
}

/** « Sur liste d'attente », avec la position quand elle est connue. */
export function waitlistLabel(position: number | null | undefined): string {
	return position && position > 0
		? `Sur liste d'attente (position ${String(position)})`
		: "Sur liste d'attente";
}
