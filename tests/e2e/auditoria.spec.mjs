/** Modo auditoria: a página aberta recarrega sozinha na versão nova e não perde o que foi digitado. */
import { test, expect } from '@playwright/test';

const A = 'a'.repeat(40);
const B = 'b'.repeat(40);

async function comCommit(context, inicial) {
  const estado = { commit: inicial };
  await context.route('**/js/config/public-config.js', (rota) => rota.fulfill({
    contentType: 'text/javascript',
    body: `export const CONFIG_PUBLICA = Object.freeze(${JSON.stringify({ ambiente: 'java-local', backend: 'java-local', apiJava: '/api', neonAuthUrl: '/api/auth', neonDataApiUrl: '/api/dados', ...(estado.commit && { auditoria: estado.commit }) })});`,
  }));
  return estado;
}

for (const caminho of ['/', '/ajuda.html']) {
  test(`recarrega sozinha quando a versão muda, e só uma vez: ${caminho}`, async ({ page, context }) => {
    const estado = await comCommit(context, A);
    await page.goto(caminho);
    await page.evaluate(() => { window.__antiga = true; });
    await page.waitForTimeout(6000);
    expect(await page.evaluate(() => window.__antiga)).toBe(true);
    const recarga = page.waitForEvent('load', { timeout: 15_000 });
    estado.commit = B;
    await recarga;
    expect(await page.evaluate(() => window.__antiga)).toBeUndefined();
    await page.evaluate(() => { window.__nova = true; });
    await page.waitForTimeout(6000);
    expect(await page.evaluate(() => window.__nova)).toBe(true);
  });
}

test('com um campo preenchido, avisa e espera o toque', async ({ page, context }) => {
  const estado = await comCommit(context, A);
  await page.goto('/ajuda.html');
  await page.evaluate(() => {
    const campo = document.createElement('input');
    campo.id = 'campo-teste';
    campo.setAttribute('aria-label', 'Teste');
    document.querySelector('main').prepend(campo);
  });
  await page.locator('#campo-teste').fill('em andamento');
  estado.commit = B;
  const aviso = page.locator('#notificacoes');
  await expect(aviso).toContainText('Chegou uma versão nova para auditar', { timeout: 15_000 });
  await expect(page.locator('#campo-teste')).toHaveValue('em andamento');
  const recarga = page.waitForEvent('load');
  await aviso.getByRole('button', { name: 'Atualizar agora' }).click();
  await recarga;
  await expect(page.locator('#campo-teste')).toHaveCount(0);
});
