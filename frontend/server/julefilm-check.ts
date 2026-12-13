// Viser hvilke julefilmer som er klare, og hva som mangler.
// Kjør: npm run julefilm:sjekk
import config from '../content/julefilm/filmer.json' with { type: 'json' };
import {
  hasAllStills,
  isReady,
  loadCatalog,
  type JulefilmConfig,
} from './julefilm.js';

const cfg = config as JulefilmConfig;
const { films, problems } = loadCatalog(cfg);
const mark = (ok: boolean) => (ok ? '✓' : '✗');

cfg.runderDel1.forEach((folders, i) => {
  console.log(`\nDel 1, runde ${i + 1}:`);
  for (const folder of folders) {
    const film = films.find((f) => f.folder === folder);
    console.log(
      `  palett ${mark(!!film?.palette)}  tittel ${mark(!!film && !film.unnamed)}  ${film?.title ?? folder}`,
    );
  }
});
console.log('\nDel 2 (stillbilder):');
for (const film of films.filter((f) => !f.unnamed))
  console.log(
    `  ${mark(hasAllStills(film, cfg))} ${Object.keys(film.stills).length}/${cfg.tidspunkterPerFilm}  ${film.title}`,
  );
if (problems.length) {
  console.log('\nMangler:');
  for (const p of problems) console.log(`  • ${p}`);
}
const ready = isReady(films, cfg);
console.log(
  ready ? '\nAlt er klart til publisering.\n' : '\nIkke klart ennå.\n',
);
process.exitCode = ready ? 0 : 1;
