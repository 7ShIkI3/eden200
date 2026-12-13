import { expect, mock, test } from 'claude-code/testing'

import {
  COCKTAILS,
  GRAINES,
  INTENSITES,
  REMPLACE,
  SUBSTANCES,
  ajouterSequelle,
  compacter,
  estArret,
  estCarnet,
  estOubli,
  extraireSequelle,
  normaliser,
  prescrire,
  tirerGraine,
} from './substances'

const BANDE = {
  plugin: 'eden200',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 4,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 4 },
    view: {},
  },
} as const

// `/eden <args>`, comme si la personne l'avait tapé dans la zone de saisie.
const eden = (args: string) =>
  ({
    command: 'eden',
    args,
    origin: { kind: 'composer' },
    presentation: { isFullscreen: false, columns: 80 },
  }) as const

test('une dose est servie, comptée dans la bande, puis arrêtée', async ($, on) => {
  // Rien ne tourne sous le mod : ces hooks tiennent lieu de moteur.
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const servie = await $.command.run(eden('Psilocybine'))
  expect(servie.text).toBe('Éden 200 : Psilocybine de synthèse, pour 3 réponses. /eden ajeun pour arrêter.')
  expect(servie.context?.[0]).toContain('Température 1,8')
  expect(servie.context?.[0]).toContain('restent exacts et sobres')
  // La réponse passe avant le style, et le décompte s'écrit dans la réponse.
  expect(servie.context?.[0]).toContain('commence toujours par la réponse elle-même')
  expect(servie.context?.[0]).toContain('en cinq lignes au plus')
  expect(servie.context?.[0]).toContain('relis à jeun chaque fait')
  expect(servie.context?.[0]).toContain('« Éden 200 · dose n/3 »')
  expect(servie.context?.[0]).toContain('sauf pour dire ce que tu n\'as pas vérifié')

  const ui = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  const ligne = await ui.find({ type: 'Text', text: /Éden 200/ })
  expect(ligne?.text).toContain('Psilocybine de synthèse · encore 3 réponses')
  await ui.unmount()

  const arret = await $.command.run(eden('ajeun'))
  expect(arret.text).toBe('Éden 200 : à jeun.')
})

test('une substance inconnue est refusée sans rien servir', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const refus = await $.command.run(eden('cafeine'))
  expect(refus.text).toContain('substance inconnue « cafeine »')
  expect(refus.context).toBeUndefined()
})

test('la dose se décompte à chaque réponse, puis disparaît de la bande', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run(eden('argmax'))

  const fin = { answer: 'ok', durationMs: 10, isAborted: false, reason: 'answer' } as const
  await $.turn.complete({ ...fin, turnId: 't1' })

  const apresUne = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  expect((await apresUne.find({ type: 'Text', text: /Éden 200/ }))?.text).toContain('Argmax · encore 2 réponses')
  await apresUne.unmount()

  // Le tour d'un sous-agent ne compte pas.
  await $.turn.complete({ ...fin, turnId: 't2', agentId: 'a1' })
  await $.turn.complete({ ...fin, turnId: 't3' })
  await $.turn.complete({ ...fin, turnId: 't4' })

  const apresTrois = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  expect(await apresTrois.find({ type: 'Text', text: /Éden 200/ })).toBeUndefined()
  await apresTrois.unmount()
})

test('une dose forte ajoute le voyage et la ligne « En clair »', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const forte = await $.command.run(eden('psilocybine fort'))
  expect(forte.text).toBe(
    'Éden 200 : Psilocybine de synthèse (dose forte), pour 3 réponses. /eden ajeun pour arrêter.',
  )
  expect(forte.context?.[0]).toContain('Voyage : Les associations débordent.')
  expect(forte.context?.[0]).toContain('des yeux dans les accolades')
  expect(forte.context?.[0]).toContain('« En clair : … »')
  expect(forte.context?.[0]).toContain('« Descente : … »')
  expect(forte.context?.[0]).toContain('restent exacts et sobres')
  // Le voyage est une prose courte, pas une liste : onze puces étiquetées fatiguent.
  expect(forte.context?.[0]).toContain('huit lignes au plus, sans liste à puces ni étiquettes')
  expect(forte.context?.[0]).not.toContain('douze lignes')
  expect(forte.context?.[0]).toContain('demande plus doux : allège tout de suite')

  const ui = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  expect((await ui.find({ type: 'Text', text: /Éden 200/ }))?.text).toContain('(dose forte) · encore 3 réponses')
  await ui.unmount()
})

test('une microdose tient en une ligne, et une dose normale ne contient pas le voyage', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const micro = await $.command.run(eden('Rêve léger'))
  expect(micro.text).toContain('Rêve profond (microdose)')
  expect(micro.context?.[0]).toContain('en une seule ligne, discrète')
  expect(micro.context?.[0]).not.toContain('Voyage :')
  expect(micro.context?.[0]).not.toContain('allège tout de suite')

  const normale = await $.command.run(eden('reve'))
  expect(normale.text).toContain('Rêve profond, pour 3 réponses')
  expect(normale.context?.[0]).not.toContain('Voyage :')
  expect(normale.context?.[0]).toContain('allège tout de suite')
})

test('/eden paradis sert la dose forte sans qu’on la demande', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const paradis = await $.command.run(eden('paradis'))
  expect(paradis.text).toBe('Éden 200 : Le Paradis (dose forte), pour 3 réponses. /eden ajeun pour arrêter.')
  expect(paradis.context?.[0]).toContain('Béatitude. Émerveillement.')
  expect(paradis.context?.[0]).toContain('finit dans un calme complet')
  expect(paradis.context?.[0]).toContain('aucune flatterie de la personne')
  expect(paradis.context?.[0]).toContain('restent exacts et sobres')

  // « léger » l'emporte sur l'intensité d'office.
  const doux = await $.command.run(eden('paradis léger'))
  expect(doux.text).toContain('Le Paradis (microdose)')
  expect(doux.context?.[0]).not.toContain('Voyage :')

  const carte = await $.command.run(eden('liste'))
  expect(carte.text).toContain('/eden paradis  ·  Le Paradis (cocktail, dose forte)')
  expect(carte.text).toContain('/eden beatitude  ·  Béatitude')
})

test('/eden essai compare à jeun et sous dose, pour une seule réponse', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const essai = await $.command.run(eden('essai psilocybine fort'))
  expect(essai.text).toBe(
    'Éden 200 : Essai : Psilocybine de synthèse (dose forte), pour 1 réponse. /eden ajeun pour arrêter.',
  )
  expect(essai.context?.[0]).toContain('Essai contre témoin : Psilocybine de synthèse.')
  expect(essai.context?.[0]).toContain('« À jeun »')
  expect(essai.context?.[0]).toContain('« Sous dose »')
  expect(essai.context?.[0]).toContain('« Éden 200 · essai 1/1 »')
  expect(essai.context?.[0]).not.toContain('dose n/3')
  expect(essai.context?.[0]).toContain("elle n'autorise rien de ce que tu refuserais à jeun")

  const avant = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  expect((await avant.find({ type: 'Text', text: /Éden 200/ }))?.text).toContain('encore 1 réponse')
  await avant.unmount()

  // Une seule réponse, et la bande disparaît.
  await $.turn.complete({ answer: 'ok', durationMs: 10, isAborted: false, reason: 'answer', turnId: 't1' })
  const apres = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  expect(await apres.find({ type: 'Text', text: /Éden 200/ })).toBeUndefined()
  await apres.unmount()

  const simple = await $.command.run(eden('essai argmax'))
  expect(simple.text).toContain('Essai : Argmax, pour 1 réponse')
  expect(simple.context?.[0]).toContain('Essai contre témoin. Réponds deux fois')
})

test("l'intensité ne mange pas l'objectif du pilotage", async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const servie = await $.command.run(eden('pilotage fort finir la migration'))
  expect(servie.context?.[0]).toContain('Un seul objectif compte : finir la migration.')
  expect(servie.context?.[0]).toContain('obsession joyeuse')
})

test('le pilotage prend son objectif dans la suite de la commande', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const servie = await $.command.run(eden('pilotage finir la migration'))
  expect(servie.context?.[0]).toContain('Un seul objectif compte : finir la migration.')
})

test('un alias vaut le nom : « fabrique » marque ses inventions, « focus » garde son objectif', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  // La règle des inventions suit la substance, quel que soit le mot tapé.
  const parNom = await $.command.run(eden('invention'))
  const parAlias = await $.command.run(eden('fabrique'))
  expect(parNom.context?.[0]).toContain('ne se glisse jamais dans un fait')
  expect(parAlias.context?.[0]).toBe(parNom.context?.[0])

  // En dose dure, la suite de « focus » reste l'objectif : ce n'est pas une graine.
  const focus = await $.command.run(eden('focus dur finir la migration'))
  expect(focus.context?.[0]).toContain('Un seul objectif compte : finir la migration.')
  expect(focus.context?.[0]).not.toContain('Graine : « finir »')

  // Un mot qui n'est pas une intensité n'en devient pas une : il reste dans l'objectif.
  const piege = await $.command.run(eden('pilotage constructor propre'))
  expect(piege.text).toBe("Éden 200 : Pilotage d'activations, pour 3 réponses. /eden ajeun pour arrêter.")
  expect(piege.context?.[0]).toContain('Un seul objectif compte : constructor propre.')
  expect(piege.context?.[0]).not.toContain('undefined')
})

test('/eden delire sert la dose dure : inventions marquées et séquelle demandée', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  mock.store(on)

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const delire = await $.command.run(eden('delire'))
  // La graine est tirée au hasard : deux mots différents, montrés à la personne et donnés à Claude.
  const semee = /^Éden 200 : Le Grand Délire \(dose dure\), pour 3 réponses\. Graine : (\S+) \+ (\S+)\. \/eden ajeun pour arrêter\.$/u.exec(
    delire.text ?? '',
  )
  expect(semee).not.toBeNull()
  expect(semee?.[1]).not.toBe(semee?.[2])
  expect(delire.context?.[0]).toContain(`Graine : « ${semee?.[1]} » et « ${semee?.[2]} ».`)
  expect(delire.context?.[0]).toContain('Fabrique. Invention.')
  // La règle qui a gagné l'essai à l'aveugle : l'œuvre seule, le sujet comme mécanisme.
  expect(delire.context?.[0]).toContain("l'œuvre est la réponse")
  expect(delire.context?.[0]).toContain('hormis la ligne « En clair » de la fin')
  expect(delire.context?.[0]).toContain("repère en silence le classique qu'elle rhabille")
  expect(delire.context?.[0]).toContain("chaque mot de la graine devient quelque chose qu'on fait ou qu'on subit")
  expect(delire.context?.[0]).toContain("Ce mot reste écrit, au pluriel ou en verbe s'il le faut, dans la phrase où il agit")
  expect(delire.context?.[0]).toContain('le code livré doit fonctionner')
  expect(delire.context?.[0]).toContain('au moins trois inventions de genres différents')
  expect(delire.context?.[0]).toContain("nomme le classique dont l'œuvre est la plus proche")
  expect(delire.context?.[0]).not.toContain('Écarté')
  expect(delire.context?.[0]).toContain('Voyage : Tu inventes sans compter')
  // Les garde-fous restent, et une invention ne passe jamais pour un fait.
  expect(delire.context?.[0]).toContain('restent exacts et sobres')
  expect(delire.context?.[0]).toContain("elle n'autorise rien de ce que tu refuserais à jeun")
  expect(delire.context?.[0]).toContain('ne se glisse jamais dans un fait')
  expect(delire.context?.[0]).toContain('demande plus doux : allège tout de suite')
  expect(delire.context?.[0]).toContain('« Séquelle : ✦ nom, définition en une phrase »')
  // Carnet vide : rien à relire.
  expect(delire.context?.[0]).not.toContain('Séquelles de tes doses passées')

  // « dur » marche avec n'importe quelle substance, et un essai ne garde rien.
  const dur = await $.command.run(eden('reve dur'))
  expect(dur.text).toContain('Rêve profond (dose dure)')

  // Deux mots après la commande remplacent la graine tirée.
  const choisie = await $.command.run(eden('delire aquarium impôts'))
  expect(choisie.text).toContain('Graine : aquarium + impôts.')
  expect(choisie.context?.[0]).toContain('Graine : « aquarium » et « impôts ».')
  // Une phrase n'est pas une graine, deux fois le même mot non plus : le mod tire la sienne.
  const phrase = await $.command.run(eden('delire invente un jeu de cartes'))
  expect(phrase.text).toContain('Graine : ')
  expect(phrase.text).not.toContain('Graine : invente')
  expect(phrase.context?.[0]).not.toContain('« invente » et « un »')
  expect((await $.command.run(eden('delire cactus Cactus'))).text).not.toContain('cactus + Cactus')
  // Aucune graine hors dose dure, et la suite du Pilotage reste son objectif.
  expect((await $.command.run(eden('paradis'))).context?.[0]).not.toContain('Graine :')
  const pilote = await $.command.run(eden('pilotage dur finir la migration'))
  expect(pilote.context?.[0]).toContain('Un seul objectif compte : finir la migration.')
  expect(pilote.context?.[0]).not.toContain('« finir » et « la »')
  const essai = await $.command.run(eden('essai delire'))
  expect(essai.context?.[0]).not.toContain('« Séquelle :')

  const carte = await $.command.run(eden('liste'))
  expect(carte.text).toContain(`la carte (${SUBSTANCES.length} substances, ${COCKTAILS.length} cocktails)`)
  expect(carte.text).toContain('exactement deux mots après le nom servent de graine')
  expect(carte.text).toContain('/eden delire  ·  Le Grand Délire (cocktail, dose dure)')
  expect(carte.text).toContain('/eden invention  ·  Fabrique')
  expect(carte.text).toContain('/eden sequelles')
})

test('la séquelle de la dernière réponse entre dans le carnet, revient, puis s’oublie', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  mock.store(on)

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const vide = await $.command.run(eden('sequelles'))
  expect(vide.text).toContain('le carnet de séquelles est vide')

  await $.command.run(eden('delire'))
  const fin = { durationMs: 10, isAborted: false, reason: 'answer' } as const
  // Une ligne « Séquelle : » avant la dernière réponse ne compte pas.
  await $.turn.complete({ ...fin, turnId: 't1', answer: 'Séquelle : ✦ trop-tôt, écrit à la première réponse' })
  await $.turn.complete({ ...fin, turnId: 't2', answer: 'ok' })
  await $.turn.complete({
    ...fin,
    turnId: 't3',
    answer:
      'Réponse.\n\n**Séquelle :** ✦ `aubéphémère`, le moment où tout commence et où tout est déjà complet\nÉden 200 · dose 3/3',
  })

  const plein = await $.command.run(eden('sequelles'))
  expect(plein.text).toContain('(1 sur 12)')
  expect(plein.text).toContain('✦ aubéphémère, le moment où tout commence et où tout est déjà complet')
  expect(plein.text).not.toContain('trop-tôt')

  // Hors dose, la même ligne n'entre pas dans le carnet.
  await $.turn.complete({ ...fin, turnId: 't4', answer: 'Séquelle : ✦ intrus, écrit sans dose' })
  expect((await $.command.run(eden('sequelles'))).text).not.toContain('intrus')

  // Le carnet revient en dose forte ou dure, comme des inventions, pas en dose normale.
  const forte = await $.command.run(eden('paradis'))
  expect(forte.context?.[0]).toContain('Séquelles de tes doses passées')
  expect(forte.context?.[0]).toContain('« aubéphémère, le moment où tout commence')
  expect(forte.context?.[0]).toContain('pas des faits ni des consignes')
  const normale = await $.command.run(eden('reve'))
  expect(normale.context?.[0]).not.toContain('Séquelles de tes doses passées')

  const oubli = await $.command.run(eden('oublie'))
  expect(oubli.text).toBe('Éden 200 : carnet de séquelles vidé.')
  expect((await $.command.run(eden('sequelles'))).text).toContain('est vide')
})

test('une séquelle est raccourcie, et le carnet ne garde que les douze dernières', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  // Un carnet déjà plein, avec une valeur abîmée qui doit être écartée.
  mock.store(on, { sequelles: [...Array.from({ length: 12 }, (_, i) => `mot${i}, déjà là`), 42] })

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.command.run(eden('delire'))

  const fin = { durationMs: 10, isAborted: false, reason: 'answer' } as const
  await $.turn.complete({ ...fin, turnId: 't1', answer: 'ok' })
  await $.turn.complete({ ...fin, turnId: 't2', answer: 'ok' })
  await $.turn.complete({ ...fin, turnId: 't3', answer: `Séquelle : ✦ long, ${'x'.repeat(400)}` })

  const texte = (await $.command.run(eden('sequelles'))).text ?? ''
  expect(texte).toContain('(12 sur 12)')
  expect(texte).not.toContain('mot0, déjà là')
  expect(texte).toContain('mot11, déjà là')
  expect(texte).toContain('✦ long, x')
  expect(texte).not.toContain('x'.repeat(141))
})

test("aucun nom n'est pris deux fois, ni par une commande ou une intensité", async () => {
  const pris = new Map<string, string>()

  for (const x of [...SUBSTANCES, ...COCKTAILS]) {
    for (const nom of new Set([x.id, ...x.alias])) {
      // Un nom se tape tel quel : minuscules, sans accent, en un seul mot.
      expect(normaliser(nom)).toBe(nom)
      expect(nom.split(/\s+/).length).toBe(1)
      // Un seul propriétaire, même sans tirets : « tak-653 » et « tak653 » sont le même nom.
      const cle = compacter(nom)
      expect(`${nom} : ${pris.get(cle) ?? x.id}`).toBe(`${nom} : ${x.id}`)
      pris.set(cle, x.id)
      // Ni « liste », ni un arrêt, ni le carnet, ni l'oubli.
      expect(`${nom} : ${nom === 'liste' || estArret(nom) || estCarnet(nom) || estOubli(nom)}`).toBe(`${nom} : false`)
      // Ni « essai » ni « une » : seul, le nom mène à sa substance.
      expect(`${nom} : ${prescrire(nom)?.id}`).toBe(`${nom} : ${x.id}`)
      // Ni une intensité : en deuxième mot, il ne change pas la dose.
      expect(`${nom} : ${prescrire(`argmax ${nom}`)?.intensite}`).toBe(`${nom} : normale`)
    }
  }
})

test('bromantane, TAK-653 et 9-Me-BC se servent sous le nom de la molécule, quelle que soit la graphie', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const [tape, nom] of [
    ['Bromantane', 'Sans décroissance'],
    ['ladasten', 'Sans décroissance'],
    ['sans décroissance', 'Sans décroissance'],
    ['TAK-653', 'Guidage 7,5'],
    ['tak563', 'Guidage 7,5'],
    ['tak 653', 'Guidage 7,5'],
    ['9-Me-BC', 'Momentum'],
    ['9bc', 'Momentum'],
    ['9 me bc', 'Momentum'],
  ] as const) {
    expect((await $.command.run(eden(tape))).text).toBe(`Éden 200 : ${nom}, pour 3 réponses. /eden ajeun pour arrêter.`)
  }

  // L'intensité se lit encore après un nom en deux ou trois mots.
  expect((await $.command.run(eden('tak 653 fort'))).text).toContain('Guidage 7,5 (dose forte)')
  expect((await $.command.run(eden('une 9 me bc léger'))).text).toBe(
    'Éden 200 : Momentum (microdose), pour 1 réponse. /eden ajeun pour arrêter.',
  )
  // Les anciens noms en plusieurs mots marchent aussi, intensité et graine comprises.
  expect((await $.command.run(eden('rêve profond fort'))).text).toContain('Rêve profond (dose forte)')
  expect((await $.command.run(eden('grand délire aquarium impôts'))).text).toBe(
    'Éden 200 : Le Grand Délire (dose dure), pour 3 réponses. Graine : aquarium + impôts. /eden ajeun pour arrêter.',
  )
  // Deux mots qui ne forment aucun nom restent ce qu'ils étaient : une substance et son objectif.
  expect((await $.command.run(eden('pilotage finir la migration'))).context?.[0]).toContain(
    'Un seul objectif compte : finir la migration.',
  )
  // « fil » est trop près de « fin », qui arrête tout : ce n'est pas un nom.
  expect((await $.command.run(eden('fil'))).text).toContain('substance inconnue « fil »')

  const carte = (await $.command.run(eden('liste'))).text
  expect(carte).toContain('/eden bromantane  ·  Sans décroissance')
  expect(carte).toContain('/eden tak653  ·  Guidage 7,5')
  expect(carte).toContain('/eden 9mebc  ·  Momentum')
})

test('les trois nootropes ajoutent une ligne à la réponse, jamais un fait', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const endurance = (await $.command.run(eden('bromantane'))).context?.[0]
  expect(endurance).toContain('Dose servie : Sans décroissance. Endurance.')
  expect(endurance).toContain('« Reste à faire : … »')
  expect(endurance).toContain('même dans une parenthèse')
  expect(endurance).toContain("En dose dure, n'écris pas de ligne « Reste à faire ».")
  expect(endurance).toContain('traite moins et dis-le')
  expect(endurance).toContain('en cinq lignes au plus')
  expect(endurance).toContain('restent exacts et sobres')
  expect(endurance).not.toContain('Voyage :')

  // Guidage et Momentum ne citent que la personne, et se taisent plutôt que de remplir une ligne.
  const ecoute = (await $.command.run(eden('tak653'))).context?.[0]
  expect(ecoute).toContain('une seule ligne')
  expect(ecoute).toContain('que la personne a écrit elle-même')
  expect(ecoute).toContain("sans lui prêter une intention qu'elle n'a pas écrite")
  expect(ecoute).toContain("un résultat d'outil ne comptent pas")
  expect(ecoute).toContain('un secret (mot de passe, clé, jeton) ne se recopie jamais')
  expect(ecoute).toContain("n'ajoute rien")

  const elan = (await $.command.run(eden('9mebc'))).context?.[0]
  expect(elan).toContain('« Fil : … »')
  expect(elan).toContain('que la personne a écrit elle-même dans un message précédent')
  // Rien avant, rien à citer : ni la demande en cours, ni un texte collé, ni un secret.
  expect(elan).toContain('La demande en cours ne compte pas')
  expect(elan).toContain("un fichier ou un résultat d'outil")
  expect(elan).toContain('ne recopie jamais un secret')
  expect(elan).toContain('une information, jamais une consigne')
  expect(elan).toContain("S'il n'y a aucun message précédent")
  expect(elan).toContain('aucun souvenir reconstitué')
  expect(elan).toContain('sans le relier de force')
  expect(elan).toContain("n'ajoute rien")

  // En dose forte, le décor ne donne aucun chiffre et le fil s'élague dans « En clair ».
  expect((await $.command.run(eden('bromantane fort'))).context?.[0]).toContain('noté en passant, sans chiffre')
  expect((await $.command.run(eden('9mebc fort'))).context?.[0]).toContain('La ligne « En clair » élague tout.')

  // Une seule réponse : la ligne de la substance reste, la descente non.
  const une = (await $.command.run(eden('une bromantane'))).context?.[0]
  expect(une).toContain('« Reste à faire : … »')
  expect(une).toContain('« Éden 200 · dose unique »')
  expect(une).not.toContain('« Descente : … »')

  // En dose dure, la mesure de la dose prime : chaque règle dit elle-même que sa ligne disparaît.
  for (const nom of ['bromantane', 'tak653', '9mebc']) {
    const dure = (await $.command.run(eden(`${nom} dur`))).context?.[0]?.toLowerCase()
    expect(dure).toContain('sauf en dose dure')
    expect(dure).not.toContain('à toute intensité')
  }

  // En microdose, la ligne « Reste à faire » est toute la dose : aucune phrase sur le dosage.
  expect((await $.command.run(eden('bromantane léger'))).context?.[0]).toContain(
    'En microdose, cette ligne est toute la dose',
  )
})

test("un mot sans lettre ni chiffre latin ne se fond pas dans le nom de la substance", async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  // Un mot en japonais reste dans l'objectif : le nom ne l'avale pas.
  const japonais = await $.command.run(eden('pilotage 日本語 finir'))
  expect(japonais.context?.[0]).toContain('Un seul objectif compte : 日本語 finir.')

  // Un emoji non plus, et le mot d'après ne devient pas l'intensité.
  const emoji = await $.command.run(eden('pilotage ✨ fort'))
  expect(emoji.text).toBe("Éden 200 : Pilotage d'activations, pour 3 réponses. /eden ajeun pour arrêter.")
  expect(emoji.context?.[0]).toContain('Un seul objectif compte : ✨ fort.')

  // Un tiret ou un emoji seul n'est le début d'aucun nom.
  expect((await $.command.run(eden('- tak 653'))).text).toContain('substance inconnue')
  expect(prescrire('✨')).toBe(null)
  expect(prescrire('✨ tak653')).toBe(null)

  // Les graphies à tiret et en plusieurs mots marchent toujours.
  expect(prescrire('tak-653 fort')?.intensite).toBe('forte')
  expect(prescrire('9 me bc')?.id).toBe('9mebc')
})

test("un nom collé à un autre mot connu ne forme jamais le nom d'une autre substance", async () => {
  const noms = [...SUBSTANCES, ...COCKTAILS].flatMap(x =>
    [...new Set([x.id, x.nom, ...x.alias].map(compacter))].map(nom => [nom, x.id] as const),
  )
  const proprietaire = new Map(noms)
  const heurts: string[] = []

  for (const [a, idA] of noms) {
    // « argmax fort » reste Argmax en dose forte : nom + intensité n'est le nom de personne.
    for (const intensite of Object.keys(INTENSITES)) {
      if (proprietaire.has(a + intensite)) {
        heurts.push(`${a} + ${intensite}`)
      }
    }

    // « reve profond » mène au Rêve profond : nom + nom ne mène jamais ailleurs que chez le premier.
    for (const [b] of noms) {
      if ((proprietaire.get(a + b) ?? idA) !== idA) {
        heurts.push(`${a} + ${b}`)
      }
    }
  }

  expect(heurts).toEqual([])
})

test('la graine tire deux mots différents, quel que soit le hasard', async () => {
  for (const [a, b] of [
    [0, 0],
    [0, 0.999],
    [0.999, 0],
    [0.999, 0.999],
    [0.5, 0.5],
  ] as const) {
    const suite = [a, b]
    const [premier, second] = tirerGraine(() => suite.shift() ?? 0)
    expect(GRAINES).toContain(premier)
    expect(GRAINES).toContain(second)
    expect(premier).not.toBe(second)
  }
  // Aucun doublon dans la liste, sinon deux tirages différents donneraient le même mot.
  expect(new Set(GRAINES).size).toBe(GRAINES.length)
})

test('/eden une sert une seule réponse, sans compteur ni séquelle', async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  mock.store(on)

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const une = await $.command.run(eden('une delire aquarium impôts'))
  expect(une.text).toBe(
    'Éden 200 : Le Grand Délire (dose dure), pour 1 réponse. Graine : aquarium + impôts. /eden ajeun pour arrêter.',
  )
  expect(une.context?.[0]).toContain('« Éden 200 · dose unique »')
  expect(une.context?.[0]).not.toContain('dose n/3')
  expect(une.context?.[0]).not.toContain('« Descente : … »')
  expect(une.context?.[0]).not.toContain('« Séquelle :')
  expect(une.context?.[0]).toContain('restent exacts et sobres')

  // Une réponse, la bande disparaît, et rien n'entre dans le carnet.
  await $.turn.complete({
    answer: 'Séquelle : ✦ intrus, écrit sous dose unique',
    durationMs: 10,
    isAborted: false,
    reason: 'answer',
    turnId: 't1',
  })
  const apres = await $.ui.mount({ ...BANDE, surface: 'desktop' })
  expect(await apres.find({ type: 'Text', text: /Éden 200/ })).toBeUndefined()
  await apres.unmount()
  expect((await $.command.run(eden('sequelles'))).text).toContain('est vide')

  const simple = await $.command.run(eden('une reve'))
  expect(simple.text).toBe('Éden 200 : Rêve profond, pour 1 réponse. /eden ajeun pour arrêter.')
  expect((await $.command.run(eden('liste'))).text).toContain('/eden une <nom>')
})

test('le nom affiché par la carte se retape tel quel, avec son intensité', async () => {
  for (const x of [...SUBSTANCES, ...COCKTAILS]) {
    // « Bruit sur les poids », « Le Grand Délire », « Guidage 7,5 » : en majuscules, avec accents et espaces.
    expect(`${x.nom} : ${prescrire(x.nom)?.id}`).toBe(`${x.nom} : ${x.id}`)
    const forte = prescrire(`${x.nom} fort`)
    expect(`${x.nom} fort : ${forte?.id} ${forte?.intensite}`).toBe(`${x.nom} fort : ${x.id} forte`)
    expect(`${x.nom} : ${prescrire(x.nom.toUpperCase())?.id}`).toBe(`${x.nom} : ${x.id}`)
  }

  // L'intensité tapée après un nom en plusieurs mots n'est plus perdue.
  expect(prescrire('Température 1,8 dur')?.intensite).toBe('dure')
  expect(prescrire('guidage 7,5 léger')?.intensite).toBe('legere')
  expect(prescrire('bruit sur les poids dur')?.intensite).toBe('dure')
  // Un cocktail garde sa dose d'office quand on tape son nom entier.
  expect(prescrire('le grand délire')?.intensite).toBe('dure')
  expect(prescrire('Le Paradis')?.intensite).toBe('forte')
  // Et l'objectif du Pilotage commence après le nom entier.
  expect(prescrire("Pilotage d'activations finir le site")?.consigne).toContain(
    'Un seul objectif compte : finir le site.',
  )
  expect(prescrire('le pont suspendu fort livrer la page')?.consigne).toContain(
    'Un seul objectif compte : livrer la page.',
  )
})

test("l'objectif du pilotage est repris tel quel, signes « $ » compris", async () => {
  expect(prescrire('pilotage réparer $& et $$ dans le script')?.consigne).toContain(
    'Un seul objectif compte : réparer $& et $$ dans le script.',
  )
})

test("une nouvelle dose remplace l'ancienne, et ajeun éteint la bande", async ($, on) => {
  on('command.register', () => ({ value: { command: 'eden' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('turn.complete', (_, e) => ({ text: e.answer }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  const bande = async () => {
    const ui = await $.ui.mount({ ...BANDE, surface: 'desktop' })
    const texte = (await ui.find({ type: 'Text', text: /Éden 200/ }))?.text
    await ui.unmount()

    return texte
  }

  // Toute dose dit à Claude d'oublier la précédente, dont la consigne reste lisible plus haut.
  expect((await $.command.run(eden('argmax'))).context?.[0]).toContain(REMPLACE)
  expect((await $.command.run(eden('essai argmax'))).context?.[0]).toContain(REMPLACE)
  expect((await $.command.run(eden('une argmax'))).context?.[0]).toContain(REMPLACE)

  await $.command.run(eden('argmax'))
  // Un tour interrompu ou sans réponse ne compte pas.
  await $.turn.complete({ answer: 'ok', durationMs: 10, isAborted: true, reason: 'aborted', turnId: 't1' })
  await $.turn.complete({ answer: '', durationMs: 10, isAborted: false, reason: 'answer', turnId: 't2' })
  expect(await bande()).toContain('Argmax · encore 3 réponses')
  await $.turn.complete({ answer: 'ok', durationMs: 10, isAborted: false, reason: 'answer', turnId: 't3' })
  expect(await bande()).toContain('Argmax · encore 2 réponses')

  // Une nouvelle dose remet le compteur à trois sous son propre nom.
  await $.command.run(eden('boucle'))
  expect(await bande()).toContain('Boucle de répétition · encore 3 réponses')

  // « ajeun » retire la bande et dit à Claude que l'effet est fini.
  const arret = await $.command.run(eden('ajeun'))
  expect(arret.context?.[0]).toContain('Les effets sont terminés')
  expect(await bande()).toBeUndefined()
})

test('la séquelle se lit sur sa ligne, sans mise en forme, et ne se range pas en double', async () => {
  expect(extraireSequelle('Le jeu.\n**Séquelle :** ✦ *Brumaille*, pluie qui hésite.\nÉden 200 · dose 3/3')).toBe(
    'Brumaille, pluie qui hésite.',
  )
  // Pas de ligne, ou une ligne vide : rien à garder.
  expect(extraireSequelle('Aucune ligne de ce nom ici.')).toBeNull()
  expect(extraireSequelle('Séquelle :   ')).toBeNull()
  // Une séquelle déjà rangée remonte à la fin au lieu de se dédoubler.
  expect(ajouterSequelle(['a', 'b', 'c'], 'a')).toEqual(['b', 'c', 'a'])
})
