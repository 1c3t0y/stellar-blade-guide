import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { SINGLE } from './helpers.js';

// Automated accessibility check (WCAG 2 A/AA, contrast included) on the main views,
// in light and dark themes.
for (const tema of ['claro', 'oscuro']) {
  test(`AA accessibility in theme ${tema}`, async ({ page }) => {
    await page.goto(SINGLE);
    await page.click('.tabs button[data-view=mas]');
    await page.selectOption('#tema-sel', tema);
    const fallas = [];
    for (const v of ['inicio', 'claude', 'lista', 'cerca', 'progreso', 'mas', 'mapa']) {
      await page.click(`.tabs button[data-view=${v}]`);
      if (v === 'cerca') {
        await page.selectOption('#c-region', 'great-desert');
        await page.selectOption('#c-camp', 'cp-oasis-supply-camp');
      }
      await page.waitForTimeout(250);
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).exclude('.leaflet-container').analyze();
      for (const x of r.violations) fallas.push(`${v}: ${x.id} (${x.nodes.length}) ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`);
    }
    await page.click('.tabs button[data-view=lista]');
    await page.locator('#lista-items [data-open]').first().click();
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).include('#detalle').analyze();
    for (const x of r.violations) fallas.push(`ficha: ${x.id} (${x.nodes.length}) ${x.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`);
    expect(fallas).toEqual([]);
  });
}
