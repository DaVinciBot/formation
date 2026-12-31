import { describe, expect, it } from 'vitest';

import { renderSafeMarkdown } from '../../src/lib/markdown';

describe('renderSafeMarkdown', () => {
	it('renders Markdown formatting', () => {
		const html = renderSafeMarkdown('Un **gras**, un *italique* et `code`.\n\n- un\n- deux');

		expect(html).toContain('<strong>gras</strong>');
		expect(html).toContain('<em>italique</em>');
		expect(html).toContain('<code>code</code>');
		expect(html).toContain('<li>un</li>');
	});

	it('keeps single line breaks typed in the textarea', () => {
		expect(renderSafeMarkdown('Avoir un PC\nNiveau débutant')).toBe(
			'<p>Avoir un PC<br />Niveau débutant</p>\n'
		);
	});

	it('shows raw HTML as text instead of interpreting it', () => {
		const html = renderSafeMarkdown('Niveau <b>débutant</b>');

		expect(html).not.toContain('<b>');
		expect(html).toContain('&lt;b&gt;débutant&lt;/b&gt;');
	});

	it('never outputs script, style, iframe, image or event handlers', () => {
		const html = renderSafeMarkdown(
			'<script>alert(1)</script>\n\n<style>p{}</style>\n\n<iframe src="https://evil.test"></iframe>\n\n<img src="x" onerror="alert(1)">\n\n![image](https://evil.test/x.png)'
		);

		expect(html).not.toMatch(/<(script|style|iframe|img)\b/);
		expect(html).not.toMatch(/<[^>]+onerror/);
	});

	it('opens links in a new tab with noopener noreferrer and drops unsafe schemes', () => {
		const html = renderSafeMarkdown('[doc](https://davincibot.fr) [x](javascript:alert(1))');

		expect(html).toContain(
			'<a href="https://davincibot.fr" target="_blank" rel="noopener noreferrer">doc</a>'
		);
		expect(html).not.toContain('javascript:');
	});

	it('returns an empty string for empty content', () => {
		expect(renderSafeMarkdown(null)).toBe('');
		expect(renderSafeMarkdown(undefined)).toBe('');
		expect(renderSafeMarkdown('   ')).toBe('');
	});
});
