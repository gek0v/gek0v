import { writeFile } from 'node:fs/promises';

const THEMES = {
  dark: {
    surface: '#161B22',
    border: '#30363D',
    text: '#E6EDF3',
    accent: '#58A6FF',
    dot: '#3FB950',
  },
  light: {
    surface: '#F6F8FA',
    border: '#D0D7DE',
    text: '#1F2328',
    accent: '#0969DA',
    dot: '#1A7F37',
  },
};

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/**
 * Render a GitHub-adaptive dark or light SVG metric badge.
 */
export function renderBadge(label, count, title, theme) {
  const colors = THEMES[theme];
  const value = count.toLocaleString('en-US');
  const width = Math.ceil(label.length * 7.2 + value.length * 8.4 + 54);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="34" role="img" aria-label="${escapeXml(label)}: ${escapeXml(value)}">
  <title>${escapeXml(title)}</title>
  <rect x="0.5" y="0.5" width="${width - 1}" height="33" rx="6" fill="${colors.surface}" stroke="${colors.border}"/>
  <circle cx="15" cy="17" r="3.5" fill="${colors.dot}"/>
  <g font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif">
    <text x="26" y="21.5" fill="${colors.text}" font-size="12.5" font-weight="500">${escapeXml(label)}</text>
    <text x="${width - 12}" y="21.5" text-anchor="end" fill="${colors.accent}" font-size="13.5" font-weight="700" font-family="ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace">${escapeXml(value)}</text>
  </g>
</svg>
`;
}

/**
 * Write both dark and light SVG variants for a profile metric badge.
 */
export async function writeBadges(directory, name, label, count, title) {
  for (const theme of ['dark', 'light']) {
    const filename = theme === 'dark' ? `${name}.svg` : `${name}-light.svg`;
    await writeFile(new URL(filename, directory), renderBadge(label, count, title, theme));
  }
}
