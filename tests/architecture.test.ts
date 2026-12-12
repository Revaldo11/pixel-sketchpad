import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** The dependency rule: source code dependencies point inward only. */
const RULES: Record<string, string[]> = {
  domain: [],
  application: ['domain'],
  infrastructure: ['domain', 'application'],
  presentation: ['domain', 'application'],
};
const ROOT = join(__dirname, '..', 'src');
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : /\.tsx?$/.test(f) ? [join(d, f)] : []));

describe('clean architecture dependency rule', () => {
  for (const [layer, allowed] of Object.entries(RULES)) {
    it(`${layer} only depends on: ${allowed.join(', ') || 'nothing in the app'}`, () => {
      for (const file of walk(join(ROOT, layer))) {
        const src = readFileSync(file, 'utf8');
        for (const m of src.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
          const spec = m[1];
          if (!spec.startsWith('.')) continue;
          const target = join(file, '..', spec).replace(ROOT + '/', '').split('/')[0];
          if (target === layer || target.endsWith('.ts') || target.endsWith('.tsx')) continue;
          expect(allowed, `${file} imports ${spec}`).toContain(target);
        }
      }
    });
  }
  it('inner layers never touch React or the DOM-only globals', () => {
    for (const layer of ['domain', 'application']) {
      for (const file of walk(join(ROOT, layer))) {
        const src = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
        expect(src, file).not.toMatch(/from\s+['"]react/);
        expect(src, file).not.toMatch(/\b(window|document|localStorage|AudioContext)\b\./);
      }
    }
  });
});
