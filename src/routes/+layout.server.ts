import { buildUserProfile, hasPermission } from '#lib/server/auth.js';
import { buildLoginUrl } from '@davincibot/lib';
import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ depends, locals, url }) => {
	depends('formation:session');

	const { safeGetSession, supabase } = locals;
	const { session, user } = await safeGetSession();

	if (!user || !session) {
		redirect(302, buildLoginUrl(url.href), { external: true });
	}

	const [canReadTraining, canManageTraining, canRequestExcuse] = await Promise.all([
		hasPermission(supabase, 'training.slot.read'),
		hasPermission(supabase, 'training.slot.manage'),
		// S'inscrire et demander une excuse sont deux droits distincts : la base
		// refuse l'excuse sans celui-ci, l'option ne s'affiche donc pas.
		hasPermission(supabase, 'absences.requests.manage.self')
	]);
	const canAccessTraining = canReadTraining || canManageTraining;
	if (!canAccessTraining) {
		redirect(302, '/unauthorized');
	}

	const { userProfile, permissions } = await buildUserProfile(supabase, user);

	// Un formateur lit les avis de ses propres créneaux sans porter de permission :
	// le lien du menu et la page de lecture en dépendent.
	const { count: trainerSlotCount } = await supabase
		.schema('formation')
		.from('training_slot')
		.select('id', { count: 'exact', head: true })
		.eq('trainer_id', user.id);

	locals.permissions = permissions;

	return {
		// Jamais de token dans les données de page : le navigateur passe par /api/session/token.
		session: { id: session.id, expires_at: session.expires_at, user_id: session.user_id },
		user,
		userProfile,
		permissions,
		canManageTraining,
		canRequestExcuse,
		canAccessTraining,
		isTrainer: (trainerSlotCount ?? 0) > 0
	};
};
