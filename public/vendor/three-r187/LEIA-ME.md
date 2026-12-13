# three.js r187 (MIT)

Cópia mínima do three.js r187 (licença MIT, em `LICENSE.txt`), usada só pela página inicial pública
(`js/features/pagina-inicial/cena.js`). O sino da página `/entrar.html` continua no three.js r160 de `vendor/three`.
Não vem de CDN.

| Arquivo aqui | Origem no pacote | Alteração |
|---|---|---|
| `three.module.js`, `three.core.js` | `build/` | nenhuma |
| `addons/loaders/GLTFLoader.js` | `examples/jsm/loaders/` | `from 'three'` trocado por `from '../../three.module.js'` |
| `addons/utils/BufferGeometryUtils.js`, `SkeletonUtils.js` | `examples/jsm/utils/` | a mesma troca |
| `addons/lines/Line2.js`, `LineSegments2.js`, `LineSegmentsGeometry.js`, `LineMaterial.js`, `LineGeometry.js` | `examples/jsm/lines/` | a mesma troca, onde havia |

A troca do `import` existe porque a CSP do app (`script-src 'self'`) não aceita o `importmap` inline. O decodificador
meshopt não entra: o GLB do sino não usa essa compressão e a CSP não aceita WebAssembly.
