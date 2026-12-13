// La pharmacopée existe deux fois : en code (hooks/substances.ts, ce que le mod sert)
// et en tableau (skills/dose/substances.md, ce que le skill lit). Ce script garde
// les deux d'accord : le code fait foi, les tableaux en sont fabriqués.
//
//   bun scripts/pharmacopee.ts            contrôle, sort en erreur si un tableau a dérivé
//   bun scripts/pharmacopee.ts --ecrire   réécrit les tableaux à partir du code
//
// Ce n'est pas un module du mod : il ne tourne que sur le poste de qui modifie le plugin.

import { readFileSync, writeFileSync } from 'node:fs'

import { COCKTAILS, MESURES, SUBSTANCES } from '../hooks/substances'

const FICHIER = new URL('../skills/dose/substances.md', import.meta.url)

/** Ce que le skill lit à la place de l'objectif que le mod glisse dans la règle du Pilotage. */
const OBJECTIF = "celui que l'utilisateur donne après le nom de la substance, sinon l'objectif en cours"

const cellule = (texte: string) => texte.replaceAll('|', '\\|').replaceAll('\n', ' ')

const ligne = (cellules: readonly string[]) => `| ${cellules.map(cellule).join(' | ')} |`

const nomsDe = (x: { id: string; alias: readonly string[] }) => [...new Set([x.id, ...x.alias])].join(', ')

const TABLEAUX: Readonly<Record<string, string>> = {
  substances: [
    ligne(['Nom', 'Noms à taper', 'Règle', 'Voyage (dose forte ou dure)']),
    '|---|---|---|---|',
    ...SUBSTANCES.map(s => ligne([s.nom, nomsDe(s), s.regle.replace('{objectif}', OBJECTIF), s.voyage])),
  ].join('\n'),
  cocktails: [
    ligne(['Nom', 'Noms à taper', 'Composants']),
    '|---|---|---|',
    ...COCKTAILS.map(c =>
      ligne([
        c.nom,
        nomsDe(c),
        c.composants.map(id => SUBSTANCES.find(s => s.id === id)?.nom ?? `(inconnu : ${id})`).join(' + '),
      ]),
    ),
  ].join('\n'),
}

const debut = (nom: string) =>
  `<!-- début:${nom} · fabriqué à partir de hooks/substances.ts par « bun scripts/pharmacopee.ts --ecrire », ne se modifie pas à la main -->`
const fin = (nom: string) => `<!-- fin:${nom} -->`

/** Le fichier avec ses tableaux refaits, ou une erreur si un repère manque. */
function refaire(texte: string): string {
  let refait = texte

  for (const [nom, tableau] of Object.entries(TABLEAUX)) {
    const de = refait.indexOf(debut(nom))
    const a = refait.indexOf(fin(nom))

    if (de === -1 || a === -1 || a < de) {
      throw new Error(`repères du tableau « ${nom} » introuvables dans skills/dose/substances.md`)
    }

    refait = `${refait.slice(0, de)}${debut(nom)}\n${tableau}\n${refait.slice(a)}`
  }

  return refait
}

const brut = readFileSync(FICHIER, 'utf8')
// Git peut rendre le fichier en fins de ligne Windows : on compare sans elles, on écrit comme on a lu.
const windows = brut.includes('\r\n')
const lu = brut.replaceAll('\r\n', '\n')
let refait = lu

try {
  refait = refaire(lu)
} catch (erreur) {
  console.error(`ERREUR : ${erreur instanceof Error ? erreur.message : erreur}`)
  process.exit(1)
}

const ecrire = process.argv.includes('--ecrire')
const ecarts: string[] = []

if (refait !== lu && ecrire) {
  writeFileSync(FICHIER, windows ? refait.replaceAll('\n', '\r\n') : refait)
  console.log('Tableaux réécrits à partir du code.')
}

if (refait !== lu && !ecrire) {
  const avant = lu.split('\n')
  const apres = refait.split('\n')
  const rang = apres.findIndex((l, i) => l !== avant[i])

  ecarts.push(
    `un tableau a dérivé du code, à la ligne ${rang + 1} :\n  doc  : ${(avant[rang] ?? '').slice(0, 160)}\n  code : ${(apres[rang] ?? '').slice(0, 160)}`,
  )
}

// La mesure de la dose dure a été réglée par des essais : le skill doit la lire mot pour mot.
if (!lu.includes(MESURES.dure.replace(/^Dose dure : /, ''))) {
  ecarts.push('la ligne « Dose dure » du tableau des intensités ne reprend plus mot pour mot la mesure du code (MESURES.dure)')
}

if (ecarts.length > 0) {
  console.error(`DÉSACCORD entre hooks/substances.ts et skills/dose/substances.md :\n- ${ecarts.join('\n- ')}`)
  console.error('Pour refaire les tableaux : bun scripts/pharmacopee.ts --ecrire')
  process.exit(1)
}

console.log(`ACCORD : ${SUBSTANCES.length} substances et ${COCKTAILS.length} cocktails, les mêmes dans le code et dans le skill.`)
