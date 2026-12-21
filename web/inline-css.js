import { join } from 'path';
import { readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'fs';

const walkSync = (dir, callback) => {
	const files = readdirSync(dir);

	files.forEach((file) => {
		const filepath = join(dir, file);
		const stats = statSync(filepath);

		if (stats.isDirectory()) {
			walkSync(filepath, callback);
		} else if (stats.isFile()) {
			callback(filepath);
		}
	});
};

// Inline the built stylesheet into index.html so the page doesn't have a render-blocking
// CSS request, drop the references to it from the JS chunks (SvelteKit would otherwise
// try to preload the file on hydration), then delete the now-unused CSS file.
const indexFile = './build/index.html';
const html = readFileSync(indexFile, { encoding: 'utf8' });

const linkRe = /<link href="([^"]+)" rel="stylesheet">/g;
const inlinedCss = [];

const newHtml = html.replace(linkRe, (match, href) => {
	const cssPath = './build' + href.replace(/^\/sink/, '');
	let css = readFileSync(cssPath, { encoding: 'utf8' });

	// The CSS references assets relative to its own directory; once inlined into the HTML
	// those paths must be resolved against the site root instead.
	const cssDir = href.slice(0, href.lastIndexOf('/') + 1);
	css = css.replace(/url\(\.\//g, `url(${cssDir}`);

	inlinedCss.push({ cssPath, base: href.slice(href.lastIndexOf('/') + 1) });

	console.log(`inlined ${href} into index.html`);

	return `<style>\n${css}\n</style>`;
});

if (inlinedCss.length > 0) {
	writeFileSync(indexFile, newHtml);
} else {
	console.log('no stylesheet link found');
}

for (const { cssPath, base } of inlinedCss) {
	const re = new RegExp(`,?["'][^"']*${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'g');

	walkSync('./build', (file) => {
		if (!file.endsWith('.js')) {
			return;
		}

		const data = readFileSync(file, { encoding: 'utf8' });
		const newData = data.replace(re, '');

		if (newData !== data) {
			writeFileSync(file, newData);
			console.log(`removed ${base} reference from ${file}`);
		}
	});

	unlinkSync(cssPath);
}
