# Nuvio Latam+ Plugin

Providers de películas, series y doramas en **español latino** para **Nuvio Media Hub**. Streams con audio latino, castellano o subtitulado desde las fuentes más populares.

---

## Plugin vs Add-on: ¿cuál es la diferencia?

Ambos conviven sin problema: puedes tener este plugin instalado junto a tantos add-ons como quieras.

Este es un plugin de nuvio. 

| Característica | Add-on | Plugin |
|---|---|---|
| Arquitectura | Cliente-servidor | Código ejecutado en el cliente |
| Ejecución de la lógica | Servidor remoto | Dispositivo donde corre Nuvio |
| Tecnología | API HTTP y respuestas JSON | JavaScript en un entorno QuickJS |
| Protocolo | Protocolo de add-ons de Stremio | Formato propio de Nuvio |
| Instalación | URL del manifiesto del add-on | Repositorio o manifiesto de plugins |
| Compatibilidad | Puede funcionar en otros clientes compatibles con Stremio | Específico de Nuvio |

---
## Instalación

Esto es un **plugin para Nuvio**. Para instalarlo:

1. Abre Nuvio y ve a **Profile → Content & Discovery → Plugins**
2. Agrega la manifest URL:
   ```
   https://streams.ticolibre.com/plugins/nuvio-latam/manifest.json
   ```
3. Haz clic en **Install Plugins repository**

---

## Providers incluidos

| Provider | Películas | Series | Score |
|---|---|---|---|
| `7movies` | ✅ | ✅ | 4/5 |
| `allcalidad` | ✅ | ✅ | 2/5 |
| `animeav1` | ✅ | ✅ | 3/5 |
| `animed23` | ✅ | ✅ | 1/5 |
| `animejl` | ✅ | ✅ | 3/5 |
| `areshd` | ✅ | ✅ | 1/5 |
| `cinecalidad` | ✅ | ❌ | 3/4 |
| `cinehax` | ✅ | ✅ | 5/5 ⭐ |
| `cinehdplus` | ✅ | ✅ | 3/5 |
| `cuevana` | ✅ | ✅ | 3/5 |
| `deepflix` | ✅ | ✅ | 0/5 |
| `detodopeliculas` | ✅ | ✅ | 3/5 |
| `doramasflix` | ❌ | ✅ | 5/5 ⭐ |
| `embed69` | ✅ | ✅ | 0/5 |
| `hdfull` | ✅ | ✅ | 3/5 |
| `henaojara` | ✅ | ✅ | 1/5 |
| `jkanime` | ✅ | ✅ | 2/5 |
| `lacartoons` | ❌ | ✅ | 2/5 |
| `lamovie` | ✅ | ✅ | 4/5 |
| `latanime` | ✅ | ✅ | 3/5 |
| `max` | ✅ | ✅ | 5/5 ⭐ |
| `monoschinos` | ✅ | ✅ | 2/5 |
| `peliculasflix` | ✅ | ❌ | 4/4 ⭐ |
| `pelispanda` | ✅ | ✅ | 4/5 |
| `pelispedia` | ✅ | ✅ | 4/5 |
| `pelisforte` | ✅ | ✅ | 2/5 |
| `pelisplus` | ✅ | ✅ | 0/5 |
| `seriesflix` | ✅ | ✅ | 5/5 ⭐ |
| `seriesmetro` | ✅ | ✅ | 3/5 |
| `tioanime` | ✅ | ✅ | 1/5 |

**Qué se probó:** a cada provider se le pasó el ID de TMDB de cada título y se llamó `getStreams(tmdbId, tipo, temporada, episodio)`. Un título cuenta como aprobado si devolvió al menos un stream con `url` o `infoHash`; `EMPTY`, `TIMEOUT` y `ERROR` cuentan como fallo.

**Score:** cantidad de títulos con al menos un stream (`OK`) sobre el total de títulos aplicables. `⭐` significa puntuación perfecta: el provider encontró **todos** los títulos de su suite.

- Los providers de **anime** se prueban contra 5 anime: *Black Clover 2nd Season*, *Jujutsu Kaisen*, *One Piece*, *Demon Slayer* y *Solo Leveling*.
- Los providers de **dibujos animados** se prueban contra 5 series: *Bob Esponja*, *Dragon Ball Z*, *Los Simpson*, *Scooby-Doo* y *2 Perros Tontos*.
- Los providers de **doramas** se prueban contra 5 doramas: *Squid Game*, *On Your Ground*, *Purple Dahlia*, *Gravity of Her* y *Us in Wonderland*.
- El resto se prueba contra 5 películas/series: *Obsession*, *Backrooms* (2026), *Parasite*, *Squid Game* y *Toy Story 5*.
- `cinecalidad` solo soporta películas, así que su máximo aplicable es `4/4`.
- `peliculasflix` también es solo de películas, así que su máximo aplicable es `4/4`.
- `lacartoons` solo soporta series, y como es un sitio de dibujos animados se mide con la suite de cartoons.
- `doramasflix` solo soporta series y se mide con la suite de doramas.
- Última prueba: **27 dic 2026** (todos los providers), con `--score --timeout=30000 --concurrency=6`. El score es una foto del momento: los sitios cambian y un provider puede fallar de forma intermitente.

---

## Pruebas locales (opcional)

El repositorio incluye `test.js` para comprobar los providers desde tu PC. **No se ejecuta dentro de Nuvio**: es solo una herramienta de desarrollo.

Requisitos: Node.js 18 o superior y `crypto-js` (`npm install crypto-js`).

```bash
node test.js                          # score: cada provider vs su suite (anime, cartoon o general)
node test.js --score --json           # mismo test, salida JSON (para actualizar el README)
node test.js --suite=anime --matrix   # matriz de todos los providers contra los 5 anime
node test.js --suite=cartoon --matrix # matriz contra los 5 dibujos animados
node test.js --suite=general --matrix # matriz contra los 5 títulos generales
node test.js --suite=doramas --matrix # matriz contra los 5 doramas
node test.js --fixtures=squidgame     # un solo título, para todos los providers
node test.js --only=jkanime -v        # un provider concreto, mostrando sus logs
node test.js --list                   # ver providers, suites y títulos sin ejecutar nada
```

Modos:

- **score** (por defecto): cada provider se prueba contra su suite y se calcula `OK / aplicables`. Los providers de anime usan la suite de anime, `lacartoons` usa la de cartoons y el resto, la general.
- **`--cascade`**: todos contra el primer título; solo los que fallan pasan al siguiente.
- **`--matrix`**: todos los providers contra todos los títulos seleccionados.

Opciones útiles: `--suite=auto|general|anime|cartoon|all`, `--fixtures=...`, `--only=...`, `--skip=...`, `--timeout=30000`, `--concurrency=6`, `--strict` (sale con error si algún provider no es perfecto).

Estados: `OK n` (n streams), `EMPTY` (respondió sin streams), `TIMEOUT`, `ERROR` y `—` (tipo no soportado). En el score, `—` no cuenta en el denominador porque ese título no aplica al provider.

---

## Descargo de Responsabilidad

**Nuvio Latam+ Plugin no tiene ninguna asociación, afiliación ni relación con los sitios web de los cuales los scripts obtienen el contenido.** 

Los administradores de esos sitios pueden en cualquier momento y sin previo aviso cerrar el sitio, mudar su contenido a otro dominio o implementar medidas que impidan el scraping. Cuando eso ocurra, uno o varios providers de este plugin pueden dejar de funcionar de un día para otro.

Por eso recomiendo no depender de una sola fuente: complementa este plugin con **add-ons** adicionales para tener siempre alternativas disponibles.
