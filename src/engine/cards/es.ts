// Hiszpański (Hiszpania, kastylijski) – nazwy i teksty kart. Brak tekstu = karta bez tekstu (jak w EN).
// Nazwy własne gry, nie z hiszpańskiego wydania oryginału.
export const ES: Record<string, [name: string, text?: string]> = {
  // ---------- podstawowe ----------
  copper: ['Ochavo'],
  silver: ['Plata'],
  gold: ['Oro'],
  homestead: ['Alquería'],
  manor: ['Señorío'],
  citadel: ['Ciudadela'],
  hex: ['Maleficio'],
  dragongold: ['Oro de Dragón'],
  palace: ['Palacio'],
  elixir: ['Elixir'],

  // ---------- Twierdza na Rozstajach ----------
  ward: ['Runa de Guarda', 'Cuando otro jugador juega un Ataque mientras tienes esta carta en la mano, no te afecta.'],
  hedgewitch: ['Curandera', 'Elimina hasta 2 cartas de tu mano.'],
  pilgrim: ['Peregrino', 'Puedes descartar una carta para obtener +1 moneda.'],
  gnome: ['Gnomo Hurgador', 'Descarta cualquier número de cartas y luego roba otras tantas.'],
  inn: ['Posada del Camino'],
  ranger: ['Batidor', 'Mira las 2 primeras cartas de tu mazo. Descarta las que quieras y devuelve el resto.'],
  herald: ['Pregonero', 'Puedes poner una carta de tu pila de descartes encima de tu mazo.'],
  tinker: ['Calderero', 'Gana una carta que cueste hasta 4 monedas.'],
  guard: ['Guardia a Sueldo', 'Cada uno de los demás jugadores con 5 o más cartas en la mano descarta una carta.'],
  lantern: ['Farolero', 'Roba hasta tener 5 cartas en la mano.'],
  tithe: [
    'Recaudador del Diezmo',
    'Si tienes un Ochavo en la mano, elimínalo para obtener +2 monedas. Si no, puedes eliminar otra carta de tu mano.',
  ],
  forgemaster: ['Maestro Herrero'],
  orchard: ['Huerto Silvestre', 'Vale 1 PV por cada 3 cartas de Acción que tengas (redondeando hacia abajo).'],
  minstrel: ['Trovador'],
  horn: ['Cuerno del Eco', 'Puedes jugar dos veces una carta de Acción de tu mano.'],
  footpad: [
    'Salteador',
    'Cada uno de los demás jugadores muestra las 2 primeras cartas de su mazo, descarta las Acciones y los Tesoros que haya entre ellas y devuelve el resto.',
  ],
  siren: ['Canto de Sirena', 'Cada uno de los demás jugadores descarta hasta quedarse con 3 cartas en la mano.'],
  scriptorium: ['Scriptorium'],
  bazaar: ['Gran Bazar'],
  banditchief: [
    'Cabecilla Bandido',
    'Cada uno de los demás jugadores muestra las 2 primeras cartas de su mazo, elimina un Tesoro mostrado que no sea un Ochavo (a su elección) y descarta el resto.',
  ],
  smelter: [
    'Fundición',
    'Puedes eliminar un Tesoro de tu mano. Gana en tu mano un Tesoro que cueste hasta 3 monedas más que él.',
  ],
  council: ['Casa del Concejo', 'Cada uno de los demás jugadores roba una carta.'],
  sage: [
    'Torre del Sabio',
    'Roba hasta tener 7 cartas en la mano. Puedes apartar las cartas de Acción que robes así; descártalas después.',
  ],
  weaver: ['Tejedora de Maleficios', 'Cada uno de los demás jugadores gana un Maleficio.'],
  artisan: [
    'Maestro Artesano',
    'Gana en tu mano una carta que cueste hasta 5 monedas. Pon una carta de tu mano encima de tu mazo.',
  ],

  // ---------- Skarbiec Smoka ----------
  hoardrat: [
    'Rata del Tesoro',
    'Muestra la primera carta de tu mazo. Si es un Tesoro, ponla en tu mano; si no, descártala.',
  ],
  clerk: ['Contable'],
  moneychanger: [
    'Cambista',
    'Puedes eliminar cualquier número de Tesoros de tu mano. + monedas iguales a su valor total, más 1 por cada carta eliminada.',
  ],
  gildedscale: ['Escama Dorada'],
  wyrmling: ['Dragoncito', 'Cada uno de los demás jugadores descarta un Maleficio o gana un Ochavo y un Maleficio.'],
  gemcutter: [
    'Tallador de Gemas',
    'Elimina una carta de tu mano. +1 {E} por cada 2 monedas que cueste (redondeando hacia abajo).',
  ],
  tribute: ['Tributo del Dragón', 'Cada uno de los demás jugadores gana un Ochavo encima de su mazo.'],
  grotto: ['Gruta del Dragón'],
  ancientcoin: ['Moneda Antigua'],
  strongroom: ['Cámara Acorazada', 'Descarta cualquier número de cartas para obtener +1 moneda por cada una.'],
  mint: [
    'Ceca Real',
    'Puedes mostrar un Tesoro de tu mano. Gana una copia de él.\n\nCuando compres esta carta, elimina todos los Tesoros que tengas en juego.',
  ],
  altar: ['Madre Dragona', 'Descarta 2 cartas.'],
  map: [
    'Plano del Tesoro',
    'Muestra cartas de tu mazo hasta mostrar un Tesoro. Descarta las demás cartas y juega ese Tesoro.',
  ],
  lair: ['Cubil del Dragón', 'Vale 1 PV por cada 5 cartas de Tesoro que tengas (redondeando hacia abajo).'],
  hoardkey: [
    'Llave del Tesoro',
    'Vale 1 moneda por cada tipo de Tesoro jugado este turno (incluida esta).',
  ],
  dragonpurse: [
    'Bolsa del Dragón',
    'Vale 1 moneda por cada Tesoro jugado este turno (incluida esta).',
  ],
  goldsmith: [
    'Orfebre',
    'Gana un Oro. Puedes eliminar un Tesoro de tu mano. Si es un Ochavo, +1 Carta; si no, +1 {E}.',
  ],
  wyrmlord: [
    'Señor de las Sierpes',
    'Cada uno de los demás jugadores descarta hasta quedarse con 3 cartas en la mano.\n\nMientras esta carta esté en juego, cuando compres una carta, +1 {E}.',
  ],
  elderdragon: [
    'Dragón Ancestral',
    'Elimina cualquier número de cartas de tu mano. Gana una carta que cueste exactamente lo mismo que el total de las cartas eliminadas.',
  ],

  // ---------- Wieża Alchemika ----------
  apprentice: [
    'Aprendiz de Laboratorio',
    'Muestra las 2 primeras cartas de tu mazo. Pon los Tesoros en tu mano y descarta el resto.',
  ],
  mortar: ['Mortero', 'Puedes eliminar un Ochavo o un Maleficio de tu mano.'],
  crystal: [
    'Bola de Cristal',
    'Mira las 5 primeras cartas de tu mazo. Descarta una, pon una en tu mano y devuelve el resto en cualquier orden.',
  ],
  quicksilver: ['Azogue', 'Si tienes un Elixir en juego, +2 monedas.'],
  vapors: ['Vapores Tóxicos', 'Cada uno de los demás jugadores elige: descartar un Tesoro o ganar un Maleficio.'],
  alembic: ['Alambique', 'Puedes eliminar una carta de Victoria de tu mano. Si lo haces, +{P} y +1 {E}.'],
  cauldron: ['Caldero Burbujeante', 'Si tienes un Elixir en juego, +1 Carta.'],
  transmute: [
    'Círculo de Transmutación',
    'Elimina una carta de tu mano. Si es…\nAcción: +2 Acciones\nCarta de Victoria: +2 Cartas\nTesoro: +2 monedas',
  ],
  retort: ['Retorta'],
  herbgarden: [
    'Huerto de Hierbas',
    'Vale 1 PV por cada 2 Elixires y cartas con un Elixir en su coste que tengas en total (redondeando hacia abajo).',
  ],
  homunculus: [
    'Homúnculo',
    'Puedes eliminar una carta de tu mano y ganar una que cueste hasta 1 más.\n\nCuando alguien juegue un Ataque: puedes mostrar esta carta y descartar una carta para que no te afecte.',
  ],
  brewer: [
    'Destilador',
    'Al final de tu turno, si tienes un Elixir en juego, puedes poner esta carta encima de tu mazo.',
  ],
  golem: ['Gólem de Barro'],
  magnumopus: ['Gran Obra', 'Gana un Oro y una Alquería.'],

  // ---------- Szepty Dworu ----------
  chambermaid: ['Doncella', 'Elige una: +1 Carta; o +1 moneda; o elimina una carta de tu mano.'],
  lacefan: ['Abanico', 'Mientras tengas esta carta en la mano, los Ataques no te afectan.'],
  gallery: ['Galería de Retratos'],
  minuet: ['Minué', 'Elige una: +1 Carta; o +1 Compra y +1 moneda.'],
  rumor: [
    'Habladuría',
    'Cada uno de los demás jugadores muestra la primera carta de su mazo. Por cada una, eliges tú: la descarta o la devuelve.',
  ],
  cupbearer: ['Copero', 'Elige una: +2 Cartas; o +2 monedas; o +1 Carta y +1 Acción.'],
  seamstress: [
    'Costurera',
    'Gana una carta que cueste hasta 4 monedas. Si es un Tesoro, ponla en tu mano.',
  ],
  familytree: [
    'Árbol Genealógico',
    '1 PV por cada 3 de tus cartas con dos tipos (p. ej., Acción–Ataque).',
  ],
  letter: [
    'Esquela de Amor',
    'Elige una: +1 moneda; o mira las 2 primeras cartas de tu mazo, pon una en tu mano y descarta la otra.',
  ],
  chamberlain: [
    'Chambelán',
    'Elige una: +2 monedas; o elimina una carta de tu mano y gana una carta que cueste hasta 2 monedas más que ella.',
  ],
  dowry: ['Dote', 'Elige una: +1 moneda; o +1 Compra.'],
  majordomo: ['Maestresala', 'Elige una: +3 Cartas; o +1 Carta y +2 Acciones; o +1 Compra y +2 monedas.'],
  scandal: ['Escándalo', 'Cada uno de los demás jugadores elige una: descartar 2 cartas o ganar un Maleficio.'],
  margravine: [
    'Condesa',
    'Elige una: +2 Cartas; o cada uno de los demás jugadores descarta hasta quedarse con 3 cartas en la mano.',
  ],
  grandball: ['Gran Baile', 'Elige dos distintas: +2 Cartas; +2 Acciones; +2 monedas; +1 Compra.'],
  ballroom: ['Salón de Baile'],
};
