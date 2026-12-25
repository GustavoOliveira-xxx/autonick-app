/**
 * Gera os ícones PNG da PWA e as versões do selo a partir de `referencias/autonick-selo-1024.png`
 * (elmo e folha do herói, recorte da logo oficial em alta definição).
 *
 * Uso: npm run icones   (requer Chromium do Playwright)
 */
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const selo = (await readFile(`${raiz}referencias/autonick-selo-1024.png`)).toString('base64');

// [arquivo, tamanho, fundo, raio do canto (%), selo (% do quadro)]; o maskable fica na zona segura central.
const saidas = [
  ['icons/favicon-32.png', 32, '', 0, 100],
  ['icons/icone-180.png', 180, '#2b1d63', 0, 88],
  ['icons/icone-192.png', 192, '#2b1d63', 20, 88],
  ['icons/icone-512.png', 512, '#2b1d63', 20, 88],
  ['icons/icone-maskable-512.png', 512, '#2b1d63', 0, 70],
  ['brand/autonick-selo-192.png', 192, '', 0, 100],
];

const navegador = await chromium.launch();
for (const [nome, tamanho, fundo, raio, parte] of saidas) {
  const p = await navegador.newPage({ viewport: { width: tamanho, height: tamanho } });
  await p.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}
    div{width:100vw;height:100vh;display:grid;place-items:center;background:${fundo || 'transparent'};border-radius:${raio}%}
    img{width:${parte}%;height:${parte}%;display:block}</style><div><img alt="" src="data:image/png;base64,${selo}"></div>`);
  await p.evaluate(() => document.images[0].decode());
  await p.screenshot({ path: `${raiz}public/assets/${nome}`, omitBackground: true });
  await p.close();
  console.log('gerado', nome);
}
await navegador.close();
