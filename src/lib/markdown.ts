import { Marked } from 'marked';
import sanitizeHtml from 'sanitize-html';

const escapeHtml = (value: string): string =>
	value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;');

/**
 * Markdown saisi dans un `textarea` : un retour à la ligne simple reste un
 * retour à la ligne (`breaks`), et le HTML écrit tel quel s'affiche en texte
 * au lieu d'être interprété.
 */
const marked = new Marked({
	gfm: true,
	breaks: true,
	renderer: {
		html({ text }) {
			return escapeHtml(text);
		}
	}
});

/** Uniquement de la mise en forme : ni script, ni style, ni iframe, ni image. */
const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
	allowedTags: [
		'p',
		'br',
		'strong',
		'b',
		'em',
		'i',
		'del',
		's',
		'code',
		'pre',
		'blockquote',
		'ul',
		'ol',
		'li',
		'hr',
		'a'
	],
	allowedAttributes: {
		a: ['href', 'title', 'target', 'rel'],
		ol: ['start']
	},
	allowedSchemes: ['http', 'https', 'mailto'],
	allowProtocolRelative: false,
	transformTags: {
		a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' })
	}
};

/**
 * Rend en HTML assaini un texte Markdown saisi par un admin (description,
 * prérequis d'une session). Le résultat peut être injecté avec `{@html}`.
 */
export function renderSafeMarkdown(markdown: string | null | undefined): string {
	if (!markdown?.trim()) {
		return '';
	}
	const rawHtml = marked.parse(markdown, { async: false });
	return sanitizeHtml(rawHtml, SANITIZE_OPTIONS);
}
