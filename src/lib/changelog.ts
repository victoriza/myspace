import type { Lang } from './types'

/**
 * What's new, newest first. `quiet: true` = a small release: listed in Novedades, but no card on the feed (v0.17).
 * The first entry is the app's version (shown in About).
 * When you release: bump package.json, add an entry here with 2–3 short lines in ES/EN/CA.
 */
export const CHANGELOG: { version: string; notes: Record<Lang, string[]>; quiet?: boolean }[] = [
  {
    version: '0.69.1',
    quiet: true,
    notes: {
      es: ['Tu viaje en Edimburgo: Camera Obscura, el rooftop 1820 y MagicFest, por si acaso.'],
      en: ['Your trip in Edinburgh: Camera Obscura, the 1820 rooftop and MagicFest, just in case.'],
      ca: ['El teu viatge a Edimburg: Camera Obscura, el rooftop 1820 i MagicFest, per si de cas.'],
    },
  },
  {
    version: '0.69.0',
    quiet: true,
    notes: {
      es: ['Edimburgo: «Tu viaje», el plan día a día para el 28–31, la Nochevieja a elegir, sitios para guardar y consejos.'],
      en: ['Edinburgh: «Your trip», the plan day by day for 28–31, New Year’s Eve to pick, places to keep and tips.'],
      ca: ['Edimburg: «El teu viatge», el pla dia a dia per al 28–31, Cap d’Any a triar, llocs per guardar i consells.'],
    },
  },
  {
    version: '0.68.1',
    quiet: true,
    notes: {
      es: ['Edimburgo: más exposiciones (Gwen John, Peter Doig, City Art Centre, Fruitmarket, Dovecot…) y Christmas at the Botanics.'],
      en: ['Edinburgh: more exhibitions (Gwen John, Peter Doig, City Art Centre, Fruitmarket, Dovecot…) and Christmas at the Botanics.'],
      ca: ['Edimburg: més exposicions (Gwen John, Peter Doig, City Art Centre, Fruitmarket, Dovecot…) i Christmas at the Botanics.'],
    },
  },
  {
    version: '0.68.0',
    quiet: true,
    notes: {
      es: ['Edimburgo con las mismas secciones que Barcelona: el cine del Cameo, comedia y teatro, conciertos de Hogmanay y folk, exposiciones y el mercado de Navidad, y un libro para leer allí.'],
      en: ['Edinburgh with the same sections as Barcelona: the Cameo’s films, comedy and theatre, Hogmanay concerts and folk, exhibitions and the Christmas market, and a book to read there.'],
      ca: ['Edimburg amb les mateixes seccions que Barcelona: el cinema del Cameo, comèdia i teatre, concerts de Hogmanay i folk, exposicions i el mercat de Nadal, i un llibre per llegir-hi.'],
    },
  },
  {
    version: '0.67.1',
    quiet: true,
    notes: {
      es: ['Edimburgo, dibujada con más detalle: el castillo con su palacio, la bandera y la Half Moon Battery, Ramsay Garden, el Hub y la corona de St Giles.'],
      en: ['Edinburgh, drawn in more detail: the castle with its palace, flag and Half Moon Battery, Ramsay Garden, the Hub and St Giles’ crown.'],
      ca: ['Edimburg, dibuixada amb més detall: el castell amb el palau, la bandera i la Half Moon Battery, Ramsay Garden, el Hub i la corona de St Giles.'],
    },
  },
  {
    version: '0.67.0',
    quiet: true,
    notes: {
      es: ['Edimburgo en Ciudad: el castillo desde el balcón, Hogmanay, folk en Sandy Bell’s, dónde comer y pubs a pie desde el castillo. En Tú → Ciudad, «Ahora estoy en».'],
      en: ['Edinburgh in City: the castle from the balcony, Hogmanay, folk at Sandy Bell’s, places to eat and pubs within a walk of the castle. In You → City, «I’m in».'],
      ca: ['Edimburg a Ciutat: el castell des del balcó, Hogmanay, folk al Sandy Bell’s, on menjar i pubs a peu des del castell. A Tu → Ciutat, «Ara sóc a».'],
    },
  },
  {
    version: '0.66.0',
    quiet: true,
    notes: {
      es: ['Balcó se prepara para viajar: cada ciudad guarda su plan y su semana, y lo de hoy sigue siendo el de casa.'],
      en: ['Balcó gets ready to travel: each city keeps its own plan and week, and today’s list stays home’s.'],
      ca: ['El Balcó es prepara per viatjar: cada ciutat guarda el seu pla i la seva setmana, i el d’avui continua sent el de casa.'],
    },
  },
  {
    version: '0.65.0',
    quiet: true,
    notes: {
      es: ['La biblioteca de casa ya no tiene tope: guarda lo que dura (hasta un año), mira unos 200 artículos al día y el móvil solo descarga lo nuevo.'],
      en: ['The home library has no ceiling now: it keeps what lasts (up to a year), looks at about 200 articles a day, and phones download only what’s new.'],
      ca: ['La biblioteca de casa ja no té sostre: guarda el que dura (fins a un any), mira uns 200 articles al dia i el mòbil només baixa el que és nou.'],
    },
  },
  {
    version: '0.64.4',
    quiet: true,
    notes: {
      es: ['Vuelven Divulcat y Bandcamp Daily, que no llegaban; la biblioteca de casa lee bien todos sus cuentos y encuentra artículos destacados de la Wikipedia en español.'],
      en: ['Divulcat and Bandcamp Daily are back (they weren’t arriving); the home library reads all its stories and finds featured articles on the Spanish Wikipedia.'],
      ca: ['Tornen Divulcat i Bandcamp Daily, que no arribaven; la biblioteca de casa llegeix bé tots els contes i troba articles destacats de la Viquipèdia en castellà.'],
    },
  },
  {
    version: '0.64.3',
    quiet: true,
    notes: {
      es: ['Tecnología trae dos fuentes nuevas: Low-tech Magazine (en inglés y en español) y Hackaday.'],
      en: ['Technology has two new sources: Low-tech Magazine (in English and Spanish) and Hackaday.'],
      ca: ['Tecnologia porta dues fonts noves: Low-tech Magazine (en anglès i en castellà) i Hackaday.'],
    },
  },
  {
    version: '0.64.2',
    quiet: true,
    notes: {
      es: ['Fuera las fuentes que no encajaban: Hacker News (solo enlaces), Game Developer (noticias de la industria), DeVuego (no responde) y Dayoscript (sin vídeos nuevos).'],
      en: ['Sources that didn’t fit are out: Hacker News (links only), Game Developer (industry news), DeVuego (doesn’t answer) and Dayoscript (no new videos).'],
      ca: ['Fora les fonts que no hi encaixaven: Hacker News (només enllaços), Game Developer (notícies de la indústria), DeVuego (no respon) i Dayoscript (sense vídeos nous).'],
    },
  },
  {
    version: '0.64.1',
    quiet: true,
    notes: {
      es: ['Lo que no caduca dura más en la biblioteca (un año la ciencia, la naturaleza o la historia), y lo que ya leíste de ella no vuelve.'],
      en: ['What doesn’t date stays longer in the library (a year for science, nature or history), and what you’ve read of it doesn’t come back.'],
      ca: ['El que no caduca dura més a la biblioteca (un any la ciència, la natura o la història), i el que ja n’has llegit no torna.'],
    },
  },
  {
    version: '0.64.0',
    quiet: true,
    notes: {
      es: ['La biblioteca puede ser tres veces más grande, y cada día se mira solo una parte, por turnos: más variedad y menos trabajo para el móvil.'],
      en: ['The library can be three times bigger, and each day only a part of it is looked at, in turns: more variety and less work for the phone.'],
      ca: ['La biblioteca pot ser tres vegades més gran, i cada dia només se’n mira una part, per torns: més varietat i menys feina per al mòbil.'],
    },
  },
  {
    version: '0.63.0',
    notes: {
      es: ['Nada de titulares sueltos: cuando una fuente solo da el titular o un avance, Balcó abre la página y trae el artículo entero; si no puede, no lo muestra.'],
      en: ['No more bare headlines: when a source only gives a title or a teaser, Balcó opens the page and brings the whole article; if it can’t, it leaves it out.'],
      ca: ['Res de titulars solts: quan una font només dona el titular o un avançament, Balcó obre la pàgina i porta l’article sencer; si no pot, no el mostra.'],
    },
  },
  {
    version: '0.62.0',
    quiet: true,
    notes: {
      es: ['La biblioteca llega por partes y se guarda en el móvil sin límite de espacio: puede crecer sin hacerse pesada.'],
      en: ['The library comes in parts and is kept on the phone without a size limit: it can grow without getting heavy.'],
      ca: ['La biblioteca arriba per parts i es desa al mòbil sense límit d’espai: pot créixer sense fer-se pesada.'],
    },
  },
  {
    version: '0.61.0',
    notes: {
      es: ['Un cuento para hoy: cada día, un cuento clásico de dominio público al final de Hoy.', 'La biblioteca crece: artículos completos de fuentes que solo daban un avance, y los mejores artículos de Wikipedia.'],
      en: ['A story for today: each day, a classic public-domain story at the end of Today.', 'The library grows: full articles from sources that only sent a teaser, and Wikipedia’s best articles.'],
      ca: ['Un conte per avui: cada dia, un conte clàssic de domini públic al final d’Avui.', 'La biblioteca creix: articles sencers de fonts que només donaven un avançament, i els millors articles de la Viquipèdia.'],
    },
  },
  {
    version: '0.60.2',
    quiet: true,
    notes: {
      es: ['La lluvia cae seguida, sin saltos, en dos capas.'],
      en: ['The rain falls steadily now, without jumps, in two layers.'],
      ca: ['La pluja cau seguida, sense salts, en dues capes.'],
    },
  },
  {
    version: '0.60.1',
    quiet: true,
    notes: {
      es: ['La biblioteca es solo para casa: llega con un enlace de la familia.'],
      en: ['The library is only for home: it comes with a family link.'],
      ca: ['La biblioteca és només per a casa: arriba amb un enllaç de la família.'],
    },
  },
  {
    version: '0.60.0',
    quiet: true,
    notes: {
      es: ['La biblioteca: artículos que no caducan, preparados en casa, llenan los días tranquilos y se pueden leer sin conexión.'],
      en: ['The library: articles that don’t date, prepared at home, fill quiet days and can be read offline.'],
      ca: ['La biblioteca: articles que no caduquen, preparats a casa, omplen els dies tranquils i es poden llegir sense connexió.'],
    },
  },
  {
    version: '0.59.0',
    notes: {
      es: ['Guarda una noticia para más tarde con el marcador: queda al final de Hoy, entera y sin conexión, hasta que la quites.', 'Las leídas se van solas al cabo de una semana.'],
      en: ['Save a story for later with the bookmark: it waits at the end of Today, whole and offline, until you take it off.', 'Read ones leave by themselves after a week.'],
      ca: ['Desa una notícia per més tard amb el marcador: queda al final d’Avui, sencera i sense connexió, fins que la treguis.', 'Les llegides se’n van soles al cap d’una setmana.'],
    },
  },
  {
    version: '0.58.1',
    quiet: true,
    notes: {
      es: ['Fuera cinco fuentes que ya no dejan leerse (Positive News, Jane Goodall, Sàpiens, Núvol) o han cerrado (Hay luz al final del túnel). The Optimist Daily, activada de inicio.'],
      en: ['Five sources gone that no longer let Balcó read them (Positive News, Jane Goodall, Sàpiens, Núvol) or have closed (Hay luz al final del túnel). The Optimist Daily is on from the start.'],
      ca: ['Fora cinc fonts que ja no es deixen llegir (Positive News, Jane Goodall, Sàpiens, Núvol) o han tancat (Hay luz al final del túnel). The Optimist Daily, activada d’inici.'],
    },
  },
  {
    version: '0.58.0',
    quiet: true,
    notes: {
      es: ['Lo de hoy vuelve a traer artículos: la mitad del tiempo es para leer, antes que imágenes, vídeos y la ciudad.', 'Las fuentes que solo envían un avance salen como «Breve» (como mucho 3 al día).', '«Ocultado hoy» agrupa por fuente.'],
      en: ['Today’s brings articles again: half the time is for reading, before pictures, videos and the city.', 'Sources that only send a teaser show as “Brief” (3 a day at most).', '“Hidden today” is grouped by source.'],
      ca: ['L’avui torna a portar articles: la meitat del temps és per llegir, abans que imatges, vídeos i la ciutat.', 'Les fonts que només envien un avançament surten com a «Breu» (com a molt 3 al dia).', '«Amagat avui» s’agrupa per font.'],
    },
  },
  {
    version: '0.57.0',
    quiet: true,
    notes: {
      es: ['Balcó se abre con más suavidad.', 'Un pequeño sol gira mientras se prepara lo de hoy.', 'El cielo se queda quieto mientras te mueves por la página.'],
      en: ['Balcó opens more smoothly.', 'A small sun turns while today gets ready.', 'The sky holds still while you scroll.'],
      ca: ['Balcó s’obre amb més suavitat.', 'Un petit sol gira mentre es prepara el d’avui.', 'El cel es queda quiet mentre et mous per la pàgina.'],
    },
  },
  {
    version: '0.56.1',
    quiet: true,
    notes: {
      es: ['Escuchar: si una voz del móvil falla, Balcó prueba con las otras antes de parar.'],
      en: ['Listening: if one of the phone’s voices fails, Balcó tries the others before stopping.'],
      ca: ['Escoltar: si una veu del mòbil falla, Balcó prova les altres abans d’aturar-se.'],
    },
  },
  {
    version: '0.56.0',
    quiet: true,
    notes: {
      es: ['Balcó estrena icono: el sol sobre el mar, visto desde la barandilla.', 'Al compartirlo se ven tu balcón y Barcelona.', 'Cuando cambias tus temas, esperas en el balcón mientras se prepara lo de hoy.'],
      en: ['Balcó has a new icon: the sun over the sea, seen from the railing.', 'Sharing it now shows your balcony and Barcelona.', 'When you change your topics, you wait on the balcony while today gets ready.'],
      ca: ['Balcó estrena icona: el sol sobre el mar, vist des de la barana.', 'En compartir-lo es veuen el teu balcó i Barcelona.', 'Quan canvies els teus temes, esperes al balcó mentre es prepara el d’avui.'],
    },
  },
  {
    version: '0.55.1',
    quiet: true,
    notes: {
      es: ['Las versiones nuevas llegan antes: Balcó mira si hay una cada vez que vuelves.'],
      en: ['New versions arrive sooner: Balcó looks for one each time you come back.'],
      ca: ['Les versions noves arriben abans: Balcó mira si n’hi ha una cada vegada que hi tornes.'],
    },
  },
  {
    version: '0.55.0',
    notes: {
      es: ['Al abrir Balcó sales a tu balcón, con el cielo de esa hora, y la página llega con él.', 'Buenos días y Hecho por hoy pasan en el mismo balcón, con la ciudad detrás.', 'Si has guardado un plan para hoy, te espera al final de Hoy y en Hecho por hoy.'],
      en: ['Opening Balcó, you step onto your balcony, under that hour’s sky, and the page comes with it.', 'Good morning and Done for today happen on the same balcony, with the city behind.', 'If you saved a plan for today, it waits at the end of Today and in Done for today.'],
      ca: ['En obrir Balcó surts al teu balcó, amb el cel d’aquella hora, i la pàgina arriba amb ell.', 'Bon dia i Fet per avui passen al mateix balcó, amb la ciutat al darrere.', 'Si has desat un pla per avui, t’espera al final d’Avui i a Fet per avui.'],
    },
  },
  {
    version: '0.54.2',
    quiet: true,
    notes: {
      es: ['Desde el balcón, la Sagrada Família, la Torre Glòries y el Arc de Triomf tienen ahora tanto detalle como la Casa Batlló, también de noche.'],
      en: ['From the balcony, the Sagrada Família, the Torre Glòries and the Arc de Triomf now have as much detail as Casa Batlló, at night too.'],
      ca: ['Des del balcó, la Sagrada Família, la Torre Glòries i l’Arc de Triomf tenen ara tant detall com la Casa Batlló, també de nit.'],
    },
  },
  {
    version: '0.54.1',
    quiet: true,
    notes: {
      es: ['En Ciudad, las secciones van directas a los planes, sin el dibujo grande.', 'El bar cerca va dentro de su plan: «Después: …», medido desde donde es.'],
      en: ['In City, the sections go straight to the plans, with no big drawing.', 'The bar nearby now sits inside its plan: “After: …”, measured from where it happens.'],
      ca: ['A Ciutat, les seccions van directes als plans, sense el dibuix gran.', 'El bar a prop va dins del seu pla: «Després: …», mesurat des d’on és.'],
    },
  },
  {
    version: '0.54.0',
    notes: {
      es: ['Balcó estrena un aspecto más tranquilo: las mismas filas y los mismos colores en todas las pantallas, y más sitio para lo que importa.', 'Hoy se abre con una imagen grande y agrupa las noticias; Ciudad, con un dibujo del plan del día y, desde las 17:00, con el de esta noche.', 'Cine, Escena, Música… se quedan en el balcón, a un toque unas de otras.'],
      en: ['Balcó has a calmer look: the same rows and colours on every screen, and more room for what matters.', 'Today opens with one big picture and groups the stories; City opens with a drawing of the day’s plan and, from 5 pm, tonight’s.', 'Cinema, Stage, Music… now stay on the balcony, one tap from each other.'],
      ca: ['Balcó estrena un aspecte més tranquil: les mateixes files i els mateixos colors a totes les pantalles, i més lloc per al que importa.', 'Avui s’obre amb una imatge gran i agrupa les notícies; Ciutat, amb un dibuix del pla del dia i, des de les 17:00, amb el d’aquesta nit.', 'Cinema, Escena, Música… es queden al balcó, a un toc les unes de les altres.'],
    },
  },
  {
    version: '0.53.1',
    quiet: true,
    notes: {
      es: ['Con el aspecto «Clara», Hoy se queda claro también de noche, y al amanecer y al atardecer la página ya no se ve gris.'],
      en: ['With the “Light” look, Today stays light at night too, and the page no longer turns grey at sunrise and sunset.'],
      ca: ['Amb l’aspecte «Clara», Avui es queda clar també de nit, i a trenc d’alba i al capvespre la pàgina ja no es veu grisa.'],
    },
  },
  {
    version: '0.53.0',
    quiet: true,
    notes: {
      es: ['Hoy y Ciudad vuelven al diseño de antes: el balcón y las tarjetas.'],
      en: ['Today and City are back to the earlier design: the balcony and the cards.'],
      ca: ['Avui i Ciutat tornen al disseny d’abans: el balcó i les targetes.'],
    },
  },
  {
    version: '0.52.1',
    quiet: true,
    notes: {
      es: ['Con el aspecto «Clara», Hoy se queda claro también de noche, y al amanecer y al atardecer la página ya no se ve gris.'],
      en: ['With the “Light” look, Today stays light at night too, and the page no longer turns grey at sunrise and sunset.'],
      ca: ['Amb l’aspecte «Clara», Avui es queda clar també de nit, i a trenc d’alba i al capvespre la pàgina ja no es veu grisa.'],
    },
  },
  {
    version: '0.52.0',
    notes: {
      es: ['Hoy se abre como una portada: la imagen del día en grande, una buena noticia y las más cortas juntas en «En un minuto».', 'Las noticias que tienen foto ahora la enseñan. La cantidad es la de siempre, y se acaba.'],
      en: ['Today opens like a front page: the day’s picture large, one good story, and the short ones together.', 'Stories that have a photo now show it. The same amount as always, and it still ends.'],
      ca: ['Avui s’obre com una portada: la imatge del dia en gran, una bona notícia i les més curtes juntes a «En un minut».', 'Les notícies que tenen foto ara l’ensenyen. La quantitat és la de sempre, i s’acaba.'],
    },
  },
  {
    version: '0.51.0',
    notes: {
      es: ['Ciudad y todas sus secciones estrenan aspecto: números grandes para los días y un color suave para el plan de cada día.', 'Lo que no se te puede pasar es ahora un cartel, y desde las 17:00 «Esta noche» va lo primero.'],
      en: ['City and all its sections have a new look: big numbers for the days and a soft colour for each day’s plan.', 'What you shouldn’t miss is now a poster, and from 17:00 “Tonight” comes first.'],
      ca: ['Ciutat i totes les seves seccions estrenen aspecte: números grans per als dies i un color suau per al pla de cada dia.', 'El que no se’t pot escapar és ara un cartell, i des de les 17:00 «Aquesta nit» va el primer.'],
    },
  },
  {
    version: '0.50.1',
    quiet: true,
    notes: {
      es: ['Desde el balcón de Ciudad se ve mejor Barcelona, y ahora también la Casa Batlló.', 'Si planeáis en pareja o con amigos, el botón también dice «Nuestro plan».'],
      en: ['You can see more of Barcelona from City’s balcony, now with Casa Batlló too.', 'If you plan with someone, the button says “Our plan” too.'],
      ca: ['Des del balcó de Ciutat es veu millor Barcelona, i ara també la Casa Batlló.', 'Si planegeu en parella o amb amics, el botó també diu «El nostre pla».'],
    },
  },
  {
    version: '0.50.0',
    notes: {
      es: ['Balcó ya tiene su balcón: Hoy mira al mar y Ciudad a Barcelona, con una maceta que cambia con los meses.', 'En Ciudad, las secciones se quedan arriba al bajar y «Tu plan» es un botón en el cielo.'],
      en: ['Balcó has its balcony now: Today looks out to sea and City over Barcelona, with a flower pot that changes with the months.', 'In City, the sections stay at the top as you scroll, and “Your plan” is a button on the sky.'],
      ca: ['Balcó ja té el seu balcó: Avui mira al mar i Ciutat a Barcelona, amb un test que canvia amb els mesos.', 'A Ciutat, les seccions es queden a dalt quan baixes i «El teu pla» és un botó al cel.'],
    },
  },
  {
    version: '0.49.2',
    quiet: true,
    notes: {
      es: ['Los planes en la calle también tienen su «Después»: ferias de la agenda y planes en Plaça de Catalunya, el Arc de Triomf y otras plazas.'],
      en: ['Plans out in the city get their «After» too: the agenda’s fairs and plans in Plaça de Catalunya, the Arc de Triomf and other squares.'],
      ca: ['Els plans al carrer també tenen el seu «Després»: fires de l’agenda i plans a la plaça de Catalunya, l’Arc de Triomf i altres places.'],
    },
  },
  {
    version: '0.49.1',
    quiet: true,
    notes: {
      es: ['Poblenou, más cerca: Bodega Marieta, Vermut & Sifó, Can Recasens, El Menjador de la Beckett y Els Tres Porquets, para antes o después de Razzmatazz, VOL o la Beckett.'],
      en: ['Poblenou, closer: Bodega Marieta, Vermut & Sifó, Can Recasens, El Menjador de la Beckett and Els Tres Porquets, for before or after Razzmatazz, VOL or the Beckett.'],
      ca: ['El Poblenou, més a prop: Bodega Marieta, Vermut & Sifó, Can Recasens, El Menjador de la Beckett i Els Tres Porquets, per abans o després de Razzmatazz, VOL o la Beckett.'],
    },
  },
  {
    version: '0.49.0',
    notes: {
      es: ['Antes o después: en una película, una función o una sala, el bar y el restaurante más cerca a pie.', 'En Tu plan, bajo un plan de tarde, adónde ir después.', 'Con lluvia, primero los planes a cubierto; «Planes para» también ordena un poco.'],
      en: ['Before or after: on a film, a show or a room, the closest bar and restaurant on foot.', 'In Your plan, under an evening plan, where to go after.', 'When it rains, indoor plans come first; «Plans for» also nudges the order a little.'],
      ca: ['Abans o després: en una pel·lícula, una funció o una sala, el bar i el restaurant més a prop a peu.', 'Al teu pla, sota un pla de tarda, on anar després.', 'Amb pluja, primer els plans a cobert; «Plans per a» també ordena una mica.'],
    },
  },
  {
    version: '0.48.0',
    notes: {
      es: ['Elige en qué idiomas llegan las noticias: Tú → Hoy → Idiomas de las noticias.', 'Las imágenes del día salen en cualquier idioma.'],
      en: ['Choose which languages your news comes in: You → Today → News languages.', 'The pictures of the day show in any language.'],
      ca: ['Tria en quins idiomes arriben les notícies: Tu → Avui → Idiomes de les notícies.', 'Les imatges del dia surten en qualsevol idioma.'],
    },
  },
  {
    version: '0.47.1',
    quiet: true,
    notes: {
      es: ['«Actualizar» responde aunque el sol quede justo detrás.'],
      en: ['“Update” responds even when the sun sits right behind it.'],
      ca: ['«Actualitzar» respon encara que el sol quedi just al darrere.'],
    },
  },
  {
    version: '0.47.0',
    notes: {
      es: ['La primera pestaña se llama Hoy: lo de cada mañana, que se acaba.', 'Ciudad se titula Tu ciudad, y la palabra «feed» deja paso a «tu Balcó».'],
      en: ['The first tab is called Today: the morning’s calm moment, which ends.', 'City is titled Your city, and the word “feed” makes way for “your Balcó”.'],
      ca: ['La primera pestanya es diu Avui: el de cada matí, que s’acaba.', 'Ciutat es titula La teva ciutat, i la paraula «feed» deixa pas a «el teu Balcó».'],
    },
  },
  {
    version: '0.46.2',
    quiet: true,
    notes: {
      es: ['«Quién lo hace» dice lo mismo: lo bueno del mundo para empezar el día, y una razón para salir.'],
      en: ['“Who makes it” says the same: the good in the world to start the day, and a reason to go out.'],
      ca: ['«Qui el fa» diu el mateix: el bo del món per començar el dia, i una raó per sortir.'],
    },
  },
  {
    version: '0.46.1',
    quiet: true,
    notes: {
      es: ['Palabras nuevas para lo que es Balcó: un rato tranquilo por la mañana y una razón para salir.'],
      en: ['New words for what Balcó is: a calm moment in the morning, and a reason to go out.'],
      ca: ['Paraules noves per al que és Balcó: una estona tranquil·la al matí i una raó per sortir.'],
    },
  },
  {
    version: '0.46.0',
    notes: {
      es: ['Comparte un plan de Ciudad: una película, una función, una sala, un sitio o un libro, con qué, dónde y cuándo.', 'Quien recibe el enlace lo ve tal cual, sin instalar nada.'],
      en: ['Share a City plan: a film, a show, a room, a place or a book, with what, where and when.', 'Whoever gets the link sees it as it is, with nothing to install.'],
      ca: ['Comparteix un pla de Ciutat: una pel·lícula, una funció, una sala, un lloc o un llibre, amb què, on i quan.', 'Qui rep l’enllaç ho veu tal qual, sense instal·lar res.'],
    },
  },
  {
    version: '0.45.0',
    notes: {
      es: ['Libros: una semana de cada cuatro, un ganador de los premios de los lectores de Goodreads.', 'Cada libro trae una sinopsis corta y un enlace para verlo en Goodreads.'],
      en: ['Books: one week in four, a winner of the Goodreads readers’ awards.', 'Every book now has a short synopsis and a link to see it on Goodreads.'],
      ca: ['Llibres: una setmana de cada quatre, un guanyador dels premis dels lectors de Goodreads.', 'Cada llibre porta una sinopsi curta i un enllaç per veure’l a Goodreads.'],
    },
  },
  {
    version: '0.44.0',
    notes: {
      es: ['Nuevo en Ciudad: «Este finde». Viernes noche, sábado y domingo, con unos pocos planes cada día: un concierto, una función, una película…', 'Tu plan queda solo con lo que guardas.'],
      en: ['New in City: “This weekend”. Friday evening, Saturday and Sunday, with a few plans each day: a concert, a show, a film…', 'Your plan now holds only what you save.'],
      ca: ['Nou a Ciutat: «Aquest cap de setmana». Divendres nit, dissabte i diumenge, amb uns quants plans cada dia: un concert, una funció, una pel·lícula…', 'El teu pla queda només amb el que deses.'],
    },
  },
  {
    version: '0.43.1',
    quiet: true,
    notes: {
      es: ['Música y Escena muestran todas las salas; «Sala pequeña» queda como filtro.', 'Un concierto guardado en Tu plan abre la página de su sala.'],
      en: ['Music and Stage show every room; “Small room” stays as a filter.', 'A concert saved in Your plan opens its room’s page.'],
      ca: ['Música i Escena mostren totes les sales; «Sala petita» queda com a filtre.', 'Un concert desat a El teu pla obre la pàgina de la seva sala.'],
    },
  },
  {
    version: '0.43.0',
    notes: {
      es: ['Guardar es igual en todas partes: el marcador, que se vuelve dorado. También en «Que no se te pase».', 'Lo que guardas vive en «Tu plan»: por días, y restaurantes, bares y el libro en «Cuando quieras».', 'Ciudad se llama Ciudad, y las secciones ya no repiten las fichas de arriba.'],
      en: ['Saving works the same everywhere: the bookmark, which turns gold. In “Don’t miss” too.', 'What you save lives in “Your plan”: by day, with restaurants, bars and the book under “Whenever you like”.', 'City is called City, and the sections no longer repeat the chips from the top.'],
      ca: ['Desar és igual a tot arreu: el marcador, que es torna daurat. També a «Que no se t’escapi».', 'El que deses viu a «El teu pla»: per dies, i restaurants, bars i el llibre a «Quan vulguis».', 'Ciutat es diu Ciutat, i les seccions ja no repeteixen les fitxes de dalt.'],
    },
  },
  {
    version: '0.42.1',
    quiet: true,
    notes: {
      es: ['Cada lunes a las 7, con tu feed, llegan los sitios nuevos para comer y el libro de la semana. El fin de semana se ve desde el lunes en Ciudad.'],
      en: ['Every Monday at 7, with your feed, the new places to eat and the week’s book arrive. The weekend shows in City from Monday.'],
      ca: ['Cada dilluns a les 7, amb el teu feed, arriben els llocs nous per menjar i el llibre de la setmana. El cap de setmana es veu des de dilluns a Ciutat.'],
    },
  },
  {
    version: '0.42.0',
    quiet: true,
    notes: {
      es: ['Nueva página «Cómo funciona Balcó» en Tú: cuándo llega tu feed, qué cambia en Ciudad cada día y cada lunes, y cómo elegimos y probamos las fuentes.'],
      en: ['New “How Balcó works” page in You: when your feed arrives, what changes in City each day and each Monday, and how we choose and try sources.'],
      ca: ['Nova pàgina «Com funciona Balcó» a Tu: quan arriba el teu feed, què canvia a Ciutat cada dia i cada dilluns, i com triem i provem les fonts.'],
    },
  },
  {
    version: '0.41.3',
    quiet: true,
    notes: {
      es: ['Ciudad se pone al día cuando vuelves a Balcó tras unas horas, aunque la app se haya quedado abierta.'],
      en: ['City catches up when you come back to Balcó after a few hours, even if the app stayed open.'],
      ca: ['Ciutat es posa al dia quan tornes a Balcó després d’unes hores, encara que l’app s’hagi quedat oberta.'],
    },
  },
  {
    version: '0.41.2',
    quiet: true,
    notes: {
      es: ['El Arc de Triomf se suma al perfil de Barcelona, junto a Montjuïc, la Sagrada Família y la Torre Glòries; al atardecer su arco se ilumina.'],
      en: ['The Arc de Triomf joins Barcelona’s skyline, next to Montjuïc, the Sagrada Família and Torre Glòries; at dusk its arch lights up.'],
      ca: ['L’Arc de Triomf s’afegeix al perfil de Barcelona, al costat de Montjuïc, la Sagrada Família i la Torre Glòries; al capvespre l’arc s’il·lumina.'],
    },
  },
  {
    version: '0.41.1',
    quiet: true,
    notes: {
      es: ['Las páginas y los enlaces usan la dirección principal, www.balco.app (balco.app sigue llevando ahí).'],
      en: ['Pages and links use the main address, www.balco.app (balco.app still takes you there).'],
      ca: ['Les pàgines i els enllaços fan servir l’adreça principal, www.balco.app (balco.app hi continua portant).'],
    },
  },
  {
    version: '0.41.0',
    notes: {
      es: ['Balcó se abre tal cual: quien llega ve el Feed y Ciudad sin configurar nada, y lo hace suyo con «Hazlo tuyo» (ciudad y lo que le gusta, en una hoja).', 'Un enlace de «Pasa tu Balcó» deja el Balcó de casa listo en un toque.'],
      en: ['Balcó opens as it is: someone new sees the Feed and City without setting anything up, and makes it theirs with “Make it yours” (city and what they like, in one sheet).', 'A “Pass your Balcó” link sets up your home’s Balcó in one tap.'],
      ca: ['Balcó s’obre tal qual: qui arriba veu el Feed i Ciutat sense configurar res, i el fa seu amb «Fes-lo teu» (ciutat i el que li agrada, en un full).', 'Un enllaç de «Passa el teu Balcó» deixa el Balcó de casa llest en un toc.'],
    },
  },
  {
    version: '0.40.1',
    quiet: true,
    notes: {
      es: ['Quien llega a una página de Ciudad desde Google o un enlace la ve tal cual, y puede empezar con Balcó cuando quiera.'],
      en: ['Someone who finds a City page on Google or through a link sees it as it is, and can start Balcó whenever they like.'],
      ca: ['Qui arriba a una pàgina de Ciutat des de Google o un enllaç la veu tal qual, i pot començar amb Balcó quan vulgui.'],
    },
  },
  {
    version: '0.40.0',
    quiet: true,
    notes: {
      es: ['Cada pantalla tiene su enlace normal (balco.app/escena, balco.app/cine/…): se puede pasar por WhatsApp y se abre ahí mismo.', 'Nuevas páginas para Ciudad y Expos.'],
      en: ['Every screen has its own plain link (balco.app/escena, balco.app/cine/…): send it on WhatsApp and it opens right there.', 'New pages for City and Exhibitions.'],
      ca: ['Cada pantalla té el seu enllaç normal (balco.app/escena, balco.app/cine/…): es pot passar per WhatsApp i s’obre allà mateix.', 'Pàgines noves per a Ciutat i Expos.'],
    },
  },
  {
    version: '0.39.1',
    quiet: true,
    notes: {
      es: ['Arreglado: con Balcó abierto en el navegador, balco.app/escena y las otras páginas de Ciudad abrían la app en vez de la página.'],
      en: ['Fixed: with Balcó open in the browser, balco.app/escena and the other City pages opened the app instead of the page.'],
      ca: ['Arreglat: amb Balcó obert al navegador, balco.app/escena i les altres pàgines de Ciutat obrien l’app en lloc de la pàgina.'],
    },
  },
  {
    version: '0.39.0',
    quiet: true,
    notes: {
      es: ['Balcó tiene páginas propias en la web para Escena, Música, Cine, Comer y beber y Libros (balco.app/escena…), para que se pueda encontrar en Google.'],
      en: ['Balcó has its own web pages for Stage, Music, Cinema, Food and drink and Books (balco.app/escena…), so it can be found on Google.'],
      ca: ['Balcó té pàgines pròpies a la web per a Escena, Música, Cinema, Menjar i beure i Llibres (balco.app/escena…), perquè es pugui trobar a Google.'],
    },
  },
  {
    version: '0.38.2',
    quiet: true,
    notes: {
      es: ['Arreglado: con Balcó instalado, abrir balco.app/sitemap.xml mostraba la app en vez del mapa del sitio.'],
      en: ['Fixed: with Balcó installed, opening balco.app/sitemap.xml showed the app instead of the sitemap.'],
      ca: ['Arreglat: amb Balcó instal·lat, obrir balco.app/sitemap.xml mostrava l’app en lloc del mapa del lloc.'],
    },
  },
  {
    version: '0.38.1',
    quiet: true,
    notes: {
      es: ['Balcó es más fácil de encontrar en Google: títulos más claros y una página de inicio que cuenta qué hay dentro.'],
      en: ['Balcó is easier to find on Google: clearer titles and a landing page that says what’s inside.'],
      ca: ['Balcó és més fàcil de trobar a Google: títols més clars i una pàgina d’inici que explica què hi ha.'],
    },
  },
  {
    version: '0.38.0',
    notes: {
      es: ['My Space ahora se llama Balcó, y vive en balco.app: tu balcón al mundo y a tu ciudad.'],
      en: ['My Space is now called Balcó, and lives at balco.app: your balcony on the world and your city.'],
      ca: ['My Space ara es diu Balcó, i viu a balco.app: el teu balcó al món i a la ciutat.'],
    },
  },
  {
    version: '0.37.0',
    notes: {
      es: ['Escena, en Ciudad: comedia, impro y teatro en salas pequeñas, con sus horas y precios de esta semana.', 'Cine, Escena, Música y Comer tienen cada una su dibujo arriba: butacas, telón, guirnalda y toldo.', 'Si empiezas ahora, empiezas en Barcelona; si vives en otra ciudad, la cambias en un toque.'],
      en: ['Stage, in City: comedy, impro and theatre in small rooms, with this week’s times and prices.', 'Cinema, Stage, Music and Food each draw their own strip: seats, a curtain, string lights and an awning.', 'New here? You start in Barcelona; living somewhere else, change it in one tap.'],
      ca: ['Escena, a Ciutat: comèdia, impro i teatre en sales petites, amb les hores i els preus d’aquesta setmana.', 'Cinema, Escena, Música i Menjar tenen cadascuna el seu dibuix a dalt: butaques, teló, garlanda i tendal.', 'Si comences ara, comences a Barcelona; si vius en una altra ciutat, la canvies amb un toc.'],
    },
  },
  {
    version: '0.36.1',
    quiet: true,
    notes: {
      es: ['Ciudad ya no se pierde las ferias de la ciudad, como la Mostra de Vins i Caves: lee la agenda entera de la semana.', 'Las ferias de vino y comida salen también en Comer y beber.'],
      en: ['City no longer misses the city’s fairs, like the Mostra de Vins i Caves: it reads the whole week’s agenda.', 'Wine and food fairs also show in Food and drink.'],
      ca: ['Ciutat ja no es perd les fires de la ciutat, com la Mostra de Vins i Caves: llegeix tota l’agenda de la setmana.', 'Les fires de vi i menjar també surten a Menjar i beure.'],
    },
  },
  {
    version: '0.36.0',
    notes: {
      es: ['Comer y beber: «Una caña cerca», las tres bodegas, tabernas y vermuterías de toda la vida más cercanas a tu punto de partida.', 'Cada una dice quién la recomienda; el horario, en el mapa.'],
      en: ['Food and drink: “A beer nearby”, the three classic bodegas, taverns and vermouth bars closest to your starting point.', 'Each says who recommends it; opening hours are on the map.'],
      ca: ['Menjar i beure: «Una canya a prop», les tres bodegues, tavernes i vermuteries de tota la vida més properes al teu punt de partida.', 'Cadascuna diu qui la recomana; l’horari, al mapa.'],
    },
  },
  {
    version: '0.35.0',
    notes: {
      es: ['Space Feed ahora se llama My Space. Todo lo demás sigue igual.'],
      en: ['Space Feed is now called My Space. Everything else stays the same.'],
      ca: ['Space Feed ara es diu My Space. Tota la resta es queda igual.'],
    },
  },
  {
    version: '0.34.2',
    quiet: true,
    notes: {
      es: ['Deslizar el Feed hacia abajo ya no trae más noticias cuando has terminado: lo nuevo llega mañana.'],
      en: ['Pulling the Feed down no longer brings more news once you’ve finished: what’s new comes tomorrow.'],
      ca: ['Estirar el Feed cap avall ja no porta més notícies quan has acabat: el que és nou arriba demà.'],
    },
  },
  {
    version: '0.34.1',
    quiet: true,
    notes: {
      es: ['Orden por dentro: nada cambia en pantalla.'],
      en: ['Tidying inside: nothing changes on screen.'],
      ca: ['Ordre per dins: res no canvia a la pantalla.'],
    },
  },
  {
    version: '0.34.0',
    notes: {
      es: ['Aspecto, en Tú → Tu cielo: con el cielo (claro de día, oscuro de noche), clara u oscura.', 'Oscura apaga un poco el cielo de día para que todo vaya a juego.'],
      en: ['Look, in You → Your sky: with the sky (light by day, dark at night), light or dark.', 'Dark dims the day sky a little so everything matches.'],
      ca: ['Aspecte, a Tu → El teu cel: amb el cel (clar de dia, fosc de nit), clara o fosca.', 'Fosca apaga una mica el cel de dia perquè tot vagi a joc.'],
    },
  },
  {
    version: '0.33.1',
    quiet: true,
    notes: {
      es: ['En el ordenador, My Space vuelve a su columna centrada.', 'Con el móvil en modo oscuro, la barra de pestañas del Feed se lee bien de día.'],
      en: ['On a computer, My Space sits in its centred column again.', 'With the phone in dark mode, the Feed’s tab bar reads well by day.'],
      ca: ['A l’ordinador, My Space torna a la seva columna centrada.', 'Amb el mòbil en mode fosc, la barra de pestanyes del Feed es llegeix bé de dia.'],
    },
  },
  {
    version: '0.33.0',
    quiet: true,
    notes: {
      es: ['Feed, Ciudad y Tú se quedan como los dejaste: cambiar de pestaña ya no los vuelve a montar.', 'Un artículo se abre con un solo gesto suave.'],
      en: ['Feed, City and You stay as you left them: switching tabs no longer rebuilds them.', 'An article opens with one soft movement.'],
      ca: ['Feed, Ciutat i Tu es queden com els vas deixar: canviar de pestanya ja no els torna a muntar.', "Un article s'obre amb un sol gest suau."],
    },
  },
  {
    version: '0.32.0',
    quiet: true,
    notes: {
      es: ['Volver de una noticia es suave: el feed te espera tal como lo dejaste, y la noticia se aparta despacio.'],
      en: ['Coming back from an item is smooth: the feed waits just as you left it, and the item eases away.'],
      ca: ['Tornar d’una notícia és suau: el feed t’espera tal com el vas deixar, i la notícia s’aparta a poc a poc.'],
    },
  },
  {
    version: '0.31.1',
    quiet: true,
    notes: {
      es: ['Una cabecera más tranquila: la ciudad y el almanaque en una sola línea suave, y «Escuchar» al lado del tiempo de hoy.'],
      en: ['A calmer header: the city and the almanac share one soft line, and Listen sits next to today’s time.'],
      ca: ['Una capçalera més tranquil·la: la ciutat i l’almanac en una sola línia suau, i «Escoltar» al costat del temps d’avui.'],
    },
  },
  {
    version: '0.31.0',
    quiet: true,
    notes: {
      es: ['Ciudad: algunos planes gratis de Barcelona Secreta, en su día, cuando dan la fecha.'],
      en: ['City: a few free plans from Barcelona Secreta, on their day, when they give the date.'],
      ca: ['Ciutat: alguns plans gratuïts de Barcelona Secreta, el seu dia, quan donen la data.'],
    },
  },
  {
    version: '0.30.3',
    quiet: true,
    notes: {
      es: ['Barcelona Secreta, en Fuentes (apagada hasta que la enciendas).'],
      en: ['Barcelona Secreta, in Sources (off until you turn it on).'],
      ca: ['Barcelona Secreta, a Fonts (apagada fins que l’encenguis).'],
    },
  },
  {
    version: '0.30.2',
    quiet: true,
    notes: {
      es: ['Menos texto: fuera las notas y pistas que no aportaban nada.'],
      en: ['Less text: notes and hints that added nothing are gone.'],
      ca: ['Menys text: fora les notes i pistes que no aportaven res.'],
    },
  },
  {
    version: '0.30.1',
    quiet: true,
    notes: {
      es: ['Libros, más limpio: sin la nota al pie.'],
      en: ['Books, cleaner: no footnote.'],
      ca: ['Llibres, més net: sense la nota al peu.'],
    },
  },
  {
    version: '0.30.0',
    notes: {
      es: ['Libros en Ciudad: un libro por semana, cada semana de una librería distinta (Gigamesh, La Central, los premios de los libreros).', 'Con enlaces a la librería y a las bibliotecas, y unas pocas presentaciones de la semana.'],
      en: ['Books in City: one book a week, each week from a different bookshop (Gigamesh, La Central, the booksellers’ prizes).', 'With links to the shop and to the libraries, and a few readings this week.'],
      ca: ['Llibres a Ciutat: un llibre per setmana, cada setmana d’una llibreria diferent (Gigamesh, La Central, els premis dels llibreters).', 'Amb enllaços a la llibreria i a les biblioteques, i unes quantes presentacions de la setmana.'],
    },
  },
  {
    version: '0.29.0',
    notes: {
      es: ['Bajo tu ciudad, una línea de almanaque: cuánta luz tiene el día (y si crece o mengua) o qué es de temporada.', 'Mantén pulsado el icono de la app: Feed, Ciudad, Música esta noche y El cielo de esta noche.'],
      en: ['Under your city, an almanac line: how much daylight there is (and whether it’s growing) or what’s in season.', 'Long-press the app icon: Feed, City, Live music tonight and Tonight’s sky.'],
      ca: ['Sota la teva ciutat, una línia d’almanac: quanta llum té el dia (i si creix o minva) o què és de temporada.', 'Mantén premuda la icona de l’app: Feed, Ciutat, Música aquesta nit i El cel d’aquesta nit.'],
    },
  },
  {
    version: '0.28.8',
    quiet: true,
    notes: {
      es: ['Fuera el sonido del mar. El Feed y «Ya vistos» van más ligeros: sombras más simples, el fondo en su propia capa y fotos pequeñas solo cuando no pesan.'],
      en: ['The sea sound is gone. The Feed and “Already seen” are lighter: simpler shadows, the background on its own layer and small pictures only where they’re cheap.'],
      ca: ['Fora el so del mar. El Feed i «Ja vistos» van més lleugers: ombres més simples, el fons en la seva pròpia capa i fotos petites només quan no pesen.'],
    },
  },
  {
    version: '0.28.7',
    quiet: true,
    notes: {
      es: ['El Feed, más ligero al desplazarse: las fotos se preparan antes de llegar y la barra de abajo ya no difumina lo que pasa por debajo.'],
      en: ['A lighter Feed to scroll: pictures are prepared before they arrive and the bottom bar no longer blurs what slides under it.'],
      ca: ['El Feed, més lleuger en desplaçar-se: les fotos es preparen abans d’arribar i la barra de baix ja no difumina el que passa per sota.'],
    },
  },
  {
    version: '0.28.6',
    quiet: true,
    notes: {
      es: ['«Ya vistos» es ahora una lista ligera: título, fuente y una foto pequeña. Se abre y se recorre sin huecos.'],
      en: ['“Already seen” is now a light list: title, source and a small picture. It opens and scrolls without gaps.'],
      ca: ['«Ja vistos» és ara una llista lleugera: títol, font i una foto petita. S’obre i es recorre sense buits.'],
    },
  },
  {
    version: '0.28.5',
    quiet: true,
    notes: {
      es: ['Más suave aún al desplazarse: mientras mueves la página, el cielo se queda quieto un instante.'],
      en: ['Even smoother scrolling: while you move the page, the sky holds still for a moment.'],
      ca: ['Encara més suau en desplaçar-se: mentre mous la pàgina, el cel es queda quiet un instant.'],
    },
  },
  {
    version: '0.28.4',
    quiet: true,
    notes: {
      es: ['Desplazarse va más suave en el móvil, sobre todo de noche: el mismo aspecto, mucho menos trabajo para el teléfono.'],
      en: ['Smoother scrolling on the phone, especially at night: the same look, far less work for the phone.'],
      ca: ['Desplaçar-se va més suau al mòbil, sobretot de nit: el mateix aspecte, molta menys feina per al telèfon.'],
    },
  },
  {
    version: '0.28.3',
    quiet: true,
    notes: {
      es: ['Silenciar el mar ahora lo corta al momento y cierra todo el sonido de la app.'],
      en: ['Muting the sea now cuts it at once and closes all of the app’s sound.'],
      ca: ['Silenciar el mar ara el talla al moment i tanca tot el so de l’app.'],
    },
  },
  {
    version: '0.28.2',
    quiet: true,
    notes: {
      es: ['Arreglado: el botón del mar vuelve a silenciarlo, y una vez silenciado no vuelve solo.'],
      en: ['Fixed: the sea button mutes it again, and once muted it doesn’t come back on its own.'],
      ca: ['Arreglat: el botó del mar torna a silenciar-lo, i un cop silenciat no torna sol.'],
    },
  },
  {
    version: '0.28.1',
    quiet: true,
    notes: {
      es: ['Arreglado: escuchar un artículo se paraba al momento en algunos Android. El mar y la voz ya no suenan a la vez, y si la voz del móvil no responde, se pausa y lo dice.'],
      en: ['Fixed: listening to an article stopped at once on some Android phones. The sea and the voice no longer play together, and if the phone’s voice doesn’t respond, it pauses and says so.'],
      ca: ['Arreglat: escoltar un article s’aturava de seguida en alguns Android. El mar i la veu ja no sonen alhora, i si la veu del mòbil no respon, es pausa i ho diu.'],
    },
  },
  {
    version: '0.28.0',
    notes: {
      es: ['Ciudad en movimiento: el día elegido se desliza y las películas cambian con calma; la barra de arriba dice en qué cine estás; las sinopsis se abren en su sitio.', 'Guardar una sesión la llena como un amanecer. Y por la tarde, la primera vez, el cielo baja la luz como en la sala.', 'Música, con el mismo ritmo: el género se desliza y la luna de «Esta noche» se enciende.'],
      en: ['City in motion: the chosen day glides and the films change calmly; the top bar tells you which cinema you’re in; synopses open in place.', 'Saving a session fills it like a sunrise. And in the evening, the first time, the sky dims like a cinema.', 'Live music, with the same rhythm: the genre glides and Tonight’s moon glows in.'],
      ca: ['Ciutat en moviment: el dia triat llisca i les pel·lícules canvien amb calma; la barra de dalt diu a quin cinema ets; les sinopsis s’obren al seu lloc.', 'Desar una sessió l’omple com una sortida de sol. I al vespre, la primera vegada, el cel abaixa la llum com a la sala.', 'Música, amb el mateix ritme: el gènere llisca i la lluna d’«Aquesta nit» s’encén.'],
    },
  },
  {
    version: '0.27.3',
    quiet: true,
    notes: {
      es: ['Más aire en Ciudad: las películas respiran, los filtros se separan del cielo y los ciclos ya no gritan en mayúsculas.', 'Arreglado: «Baron Münchausen» con su mayúscula.'],
      en: ['More room in City: films breathe, the filters sit away from the sky and series no longer shout in capitals.', 'Fixed: “Baron Münchausen” keeps its capital.'],
      ca: ['Més aire a Ciutat: les pel·lícules respiren, els filtres se separen del cel i els cicles ja no criden en majúscules.', 'Arreglat: «Baron Münchausen» amb la seva majúscula.'],
    },
  },
  {
    version: '0.27.2',
    quiet: true,
    notes: {
      es: ['Lo que acabas de leer se queda un momento en su sitio y luego se pliega con calma en «ya vistos».'],
      en: ['What you just read stays in place for a moment, then folds calmly into “already seen”.'],
      ca: ['El que acabes de llegir es queda un moment al seu lloc i després es plega amb calma a «ja vistos».'],
    },
  },
  {
    version: '0.27.1',
    quiet: true,
    notes: {
      es: ['Arreglado: un restaurante guardado ya no se pierde al volver a abrir la app.'],
      en: ['Fixed: a saved restaurant no longer disappears when you reopen the app.'],
      ca: ['Arreglat: un restaurant desat ja no es perd en tornar a obrir l’app.'],
    },
  },
  {
    version: '0.27.0',
    quiet: true,
    notes: {
      es: ['Orden por dentro: Ciudad, las listas hechas a mano y los estilos, más fáciles de cuidar y de ampliar. Nada cambia a la vista.', 'Fuera la nota de YouTube en Tú.'],
      en: ['Tidying inside: City, the hand-picked lists and the styles are easier to look after and to grow. Nothing changes on screen.', 'The YouTube note in You is gone.'],
      ca: ['Ordre per dins: Ciutat, les llistes fetes a mà i els estils, més fàcils de cuidar i d’ampliar. No canvia res a la vista.', 'Fora la nota de YouTube a Tu.'],
    },
  },
  {
    version: '0.26.1',
    quiet: true,
    notes: {
      es: ['Las fechas de algunas fuentes (como ISGlobal) se leían mal y sus noticias viejas parecían nuevas; ya no.', 'Las invitaciones a eventos que ya pasaron se quedan fuera, en Filtros → «Ya pasó».'],
      en: ['Some sources’ dates (like ISGlobal’s) were misread, so old posts looked new; not any more.', 'Invitations to events that already happened stay out, under Filters → “Already happened”.'],
      ca: ['Les dates d’algunes fonts (com ISGlobal) es llegien malament i les notícies velles semblaven noves; ja no.', 'Les invitacions a esdeveniments que ja han passat queden fora, a Filtres → «Ja ha passat».'],
    },
  },
  {
    version: '0.26.0',
    quiet: true,
    notes: {
      es: ['Si dejas la app abierta y vuelves al día siguiente, empieza de nuevo: Buenos días por la mañana (o «preparando tu día» por la tarde) y el feed de hoy desde arriba.'],
      en: ['If you leave the app open and come back the next day, it starts afresh: Good morning in the morning (or “getting your day ready” later) and today’s feed from the top.'],
      ca: ['Si deixes l’app oberta i hi tornes l’endemà, comença de nou: Bon dia al matí (o «preparant el teu dia» a la tarda) i el feed d’avui des de dalt.'],
    },
  },
  {
    version: '0.25.0',
    notes: {
      es: ['Comer, en Ciudad: cada lunes, dos sitios a pie (uno cerca y otro un poco más lejos) de las guías de confianza: Time Out, The Infatuation, Michelin, Repsol…', 'Una semana sí y otra no, un tercero que vale el paseo. Cada sitio dice quién lo recomienda, sin puntuaciones ni reseñas.', 'Los paseos se cuentan desde el metro Arc de Triomf; cámbialo en Tú → Tu ciudad (se queda en tu móvil).'],
      en: ['Food, in City: every Monday, two places to walk to (one close, one a bit further) from trusted guides: Time Out, The Infatuation, Michelin, Repsol…', 'Every other week, a third that’s worth the walk. Each place says who recommends it, with no ratings or reviews.', 'Walks count from the Arc de Triomf metro; change it in You → Your city (it stays on your phone).'],
      ca: ['Menjar, a Ciutat: cada dilluns, dos llocs a peu (un a prop i un altre una mica més lluny) de les guies de confiança: Time Out, The Infatuation, Michelin, Repsol…', 'Una setmana sí i una altra no, un tercer que val la passejada. Cada lloc diu qui el recomana, sense puntuacions ni ressenyes.', 'Les passejades es compten des del metro Arc de Triomf; canvia-ho a Tu → La teva ciutat (es queda al teu mòbil).'],
    },
  },
  {
    version: '0.24.1',
    quiet: true,
    notes: {
      es: ['En noches con algo en el cielo, la línea de tu ciudad lo dice («Gemínidas esta noche»); el cielo de esta noche también está en Tú → Tu cielo.', 'La luna nueva ya no se dibuja como si brillara; las tarjetas de Hecho por hoy se leen mejor.'],
      en: ['On nights with something in the sky, your city line says so (“Geminids tonight”); tonight’s sky is also in You → Your sky.', 'The new moon no longer looks lit; Done for today’s cards are easier to read.'],
      ca: ['Les nits amb alguna cosa al cel, la línia de la teva ciutat ho diu («Gemínides aquesta nit»); el cel d’aquesta nit també és a Tu → El teu cel.', 'La lluna nova ja no es dibuixa com si brillés; les targetes de Fet per avui es llegeixen millor.'],
    },
  },
  {
    version: '0.24.0',
    notes: {
      es: ['El cielo de esta noche: toca tu ciudad (o el sol, o la luna) y verás la luna, los planetas que se ven y lo que viene, como las Gemínidas del 13 de diciembre.', 'Barcelona de fiesta en el cielo: luces de Navidad, los Reyes, Sant Jordi, Sant Joan y la Mercè. Con buen tiempo, Ciudad te propone un atardecer y, el finde, un paseo.', 'Desliza el feed hacia abajo y sube la marea; de noche la luz se vuelve de vela, y si quieres, el sonido del mar al terminar el día.'],
      en: ['Tonight’s sky: tap your city (or the sun, or the moon) to see the moon, the planets you can see and what’s coming, like the Geminids on 13 December.', 'Barcelona celebrating on the sky: Christmas lights, the Three Kings, Sant Jordi, Sant Joan and La Mercè. On a good day City suggests a sunset spot and, at the weekend, a walk.', 'Pull the feed down and the tide rises; late at night the light turns to candlelight, and if you like, the sound of the sea when the day is done.'],
      ca: ['El cel d’aquesta nit: toca la teva ciutat (o el sol, o la lluna) i veuràs la lluna, els planetes que es veuen i el que ve, com les Gemínides del 13 de desembre.', 'Barcelona de festa al cel: llums de Nadal, els Reis, Sant Jordi, Sant Joan i la Mercè. Amb bon temps, Ciutat et proposa una posta de sol i, el cap de setmana, una passejada.', 'Llisca el feed cap avall i puja la marea; de nit la llum es torna d’espelma, i si vols, el so del mar en acabar el dia.'],
    },
  },
  {
    version: '0.23.1',
    quiet: true,
    notes: {
      es: ['Más aire en Ciudad: sin textos de instrucciones, títulos en minúsculas y las listas largas de músicos en «A, B y 2 más».', 'Cada plan en dos líneas y los filtros de Música en una sola fila.'],
      en: ['More room in City: no instruction texts, titles out of capitals and long line-ups as “A, B and 2 more”.', 'Each plan on two lines and Live music’s filters in a single row.'],
      ca: ['Més aire a Ciutat: sense textos d’instruccions, títols en minúscules i les llistes llargues de músics en «A, B i 2 més».', 'Cada pla en dues línies i els filtres de Música en una sola fila.'],
    },
  },
  {
    version: '0.23.0',
    notes: {
      es: ['Más acogedor: las pantallas se asientan con calma, los días de Ciudad se abren en su sitio y lo guardado se vuelve dorado.', 'Al bajar, el título queda en una barra fina y las nubes van más despacio que la página. Pájaros al amanecer, una estrella fugaz de noche y luces en el mar al terminar el día.', 'Un papel cálido de fondo, tarjetas más suaves y esperas con calma en vez de un círculo que gira.'],
      en: ['Cosier: screens settle in calmly, City’s days open in place and what you save turns gold.', 'As you scroll, the title stays in a slim bar and the clouds move slower than the page. Birds at dawn, a shooting star at night and lights on the sea when the day is done.', 'A warm paper background, softer cards and calm waiting instead of a spinning circle.'],
      ca: ['Més acollidor: les pantalles s’assenten amb calma, els dies de Ciutat s’obren al seu lloc i el que guardes es torna daurat.', 'En baixar, el títol queda en una barra fina i els núvols van més a poc a poc que la pàgina. Ocells a l’alba, una estrella fugaç de nit i llums al mar en acabar el dia.', 'Un paper càlid de fons, targetes més suaus i esperes amb calma en lloc d’un cercle que gira.'],
    },
  },
  {
    version: '0.22.0',
    notes: {
      es: ['Ciudad, con más calma: tres planes hoy y dos mañana; el resto de días es una línea que se abre al tocarla.', 'En Música en directo, «Esta noche» enseña tres como mucho, y las agendas de fuera son tres para empezar (cambian con el estilo que elijas).', 'Primero va lo que has guardado y tus salas, luego lo que solo pasa una vez; todo lo demás sigue ahí con «Ver más».'],
      en: ['City, calmer: three plans today and two tomorrow; the other days are one line that opens when you tap it.', 'In Live music, “Tonight” shows three at most, and the outside listings start with three (they follow the style you pick).', 'What you saved and your venues come first, then what happens only once; everything else is still there under “See more”.'],
      ca: ['Ciutat, amb més calma: tres plans avui i dos demà; la resta de dies és una línia que s’obre en tocar-la.', 'A Música en directe, «Aquesta nit» n’ensenya tres com a molt, i les agendes de fora són tres per començar (canvien amb l’estil que triïs).', 'Primer va el que has guardat i les teves sales, després el que només passa un cop; tota la resta continua aquí amb «Veure’n més».'],
    },
  },
  {
    version: '0.21.1',
    quiet: true,
    notes: {
      es: ['Dos salas más en Música en directo: Sala Bóveda y Razzmatazz. Y Ceferino dice por dónde se entra (la escalera de Razzmatazz 2 y 3).'],
      en: ['Two more venues in Live music: Sala Bóveda and Razzmatazz. And Ceferino says how to get in (up the stairs to Razzmatazz 2 and 3).'],
      ca: ['Dues sales més a Música en directe: Sala Bóveda i Razzmatazz. I Ceferino diu per on s’entra (l’escala de Razzmatazz 2 i 3).'],
    },
  },
  {
    version: '0.21.0',
    notes: {
      es: ['Música en directo trae más conciertos de las salas pequeñas: ahora también del calendario de Las Gafas de Mike.', 'Dos salas nuevas, Freedonia (Raval) y Meteoro (Poble-sec), y la jam de 23 Robadors a su hora de verdad (miércoles, 21:00).', '«Más agendas» va en grupos cortos: agendas, rock y metal, jazz y entradas.'],
      en: ['Live music brings more gigs from the small rooms: now also from Las Gafas de Mike’s calendar.', 'Two new venues, Freedonia (Raval) and Meteoro (Poble-sec), and 23 Robadors’ jam at its real time (Wednesdays, 21:00).', '“More listings” comes in short groups: listings, rock and metal, jazz and tickets.'],
      ca: ['Música en directe porta més concerts de les sales petites: ara també del calendari de Las Gafas de Mike.', 'Dues sales noves, Freedonia (Raval) i Meteoro (Poble-sec), i la jam de 23 Robadors a la seva hora de debò (dimecres, 21:00).', '«Més agendes» va en grups curts: agendes, rock i metal, jazz i entrades.'],
    },
  },
  {
    version: '0.20.3',
    quiet: true,
    notes: {
      es: ['Las imágenes se guardan en tu móvil durante un día: al cambiar de pestaña salen al momento, y las de hoy se ven también sin conexión.'],
      en: ['Pictures are kept on your phone for a day: switching tabs shows them at once, and today’s pictures show offline too.'],
      ca: ['Les imatges es guarden al teu mòbil durant un dia: en canviar de pestanya surten a l’instant, i les d’avui es veuen també sense connexió.'],
    },
  },
  {
    version: '0.20.2',
    quiet: true,
    notes: {
      es: ['Arreglado: la pestaña Tú siempre abre Tú (no la última página de ajustes), y «Atrás» en sus páginas vuelve a Tú, no a Música.'],
      en: ['Fixed: the You tab always opens You (not the last settings page), and Back on its pages returns to You, not to Live music.'],
      ca: ['Arreglat: la pestanya Tu sempre obre Tu (no l’última pàgina d’ajustos), i «Enrere» a les seves pàgines torna a Tu, no a Música.'],
    },
  },
  {
    version: '0.20.1',
    quiet: true,
    notes: {
      es: ['Arreglado: en algunos Android, en las páginas de Ciudad (y de Tú) la barra de pestañas quedaba medio cortada abajo.'],
      en: ['Fixed: on some Android phones, the tab bar was half cut off at the bottom on City’s (and You’s) pages.'],
      ca: ['Arreglat: en alguns Android, a les pàgines de Ciutat (i de Tu) la barra de pestanyes quedava mig tallada a baix.'],
    },
  },
  {
    version: '0.20.0',
    notes: {
      es: ['Cada pestaña se queda como la dejaste hasta el final del día: el chip del Feed, la página de Ciudad, el día del cine, los filtros de música y dónde ibas. Toca la pestaña en la que estás para volver a su inicio.', 'Música en directo, más clara: «Esta noche» siempre arriba, luego «Mañana» y los próximos días; salas pequeñas primero.', 'Solo cuenta como visto lo que abres (escuchar los titulares ya no lo marca). «Terminar por hoy» queda lejos de las pestañas, y en «Hecho por hoy» puedes «Seguir leyendo hoy».'],
      en: ['Each tab stays as you left it until the end of the day: the Feed’s chip, City’s page, the cinema’s day, the music filters and where you were. Tap the tab you’re on to go back to its start.', 'Live music, clearer: “Tonight” always on top, then “Tomorrow” and the next few days; small rooms first.', 'Only what you open counts as seen (listening to the headlines no longer marks it). “Finish for today” sits away from the tabs, and “Done for today” lets you “Keep reading today”.'],
      ca: ['Cada pestanya es queda com la vas deixar fins al final del dia: el xip del Feed, la pàgina de Ciutat, el dia del cinema, els filtres de música i on eres. Toca la pestanya on ets per tornar al seu inici.', 'Música en directe, més clara: «Aquesta nit» sempre a dalt, després «Demà» i els propers dies; sales petites primer.', 'Només compta com a vist el que obres (escoltar els titulars ja no ho marca). «Acabar per avui» queda lluny de les pestanyes, i a «Fet per avui» pots «Continuar llegint avui».'],
    },
  },
  {
    version: '0.19.1',
    quiet: true,
    notes: {
      es: ['«Escuchar los titulares de hoy»: el botón del feed dice lo que hace. Lee el título y la primera frase de cada noticia; dentro de cada una, «Escuchar» la lee entera.'],
      en: ['“Listen to today’s headlines”: the feed’s button now says what it does. It reads each story’s title and first sentence; inside a story, “Listen” reads all of it.'],
      ca: ['«Escoltar els titulars d’avui»: el botó del feed diu el que fa. Llegeix el títol i la primera frase de cada notícia; dins de cadascuna, «Escoltar» la llegeix sencera.'],
    },
  },
  {
    version: '0.19.0',
    notes: {
      es: ['Ciudad → Música en directo: salas pequeñas, jams y bandas de aquí. «Esta noche» arriba y filtros por estilo, gratis y sala pequeña.', 'Salas: diez sitios elegidos a mano, cada uno con su página, sus noches habituales (confírmalas en su web) y cómo llegar. Marca con ☆ las tuyas y sus conciertos saldrán primero.', 'Solo lo que traen betevé y la agenda abierta de Barcelona; para más, enlaces a agendas de fuera.'],
      en: ['City → Live music: small rooms, jams and local bands. “Tonight” at the top and filters by style, free and small room.', 'Venues: ten hand-picked places, each with its own page, its regular nights (check them on their website) and how to get there. Star yours with ☆ and their gigs come first.', 'Only what betevé and Barcelona’s open agenda carry; for more, links to outside listings.'],
      ca: ['Ciutat → Música en directe: sales petites, jams i bandes d’aquí. «Aquesta nit» a dalt i filtres per estil, gratis i sala petita.', 'Sales: deu llocs triats a mà, cadascun amb la seva pàgina, les seves nits habituals (confirma-les al seu web) i com arribar-hi. Marca amb ☆ les teves i els seus concerts sortiran primer.', 'Només el que porten betevé i l’agenda oberta de Barcelona; per a més, enllaços a agendes de fora.'],
    },
  },
  {
    version: '0.18.0',
    notes: {
      es: ['Pequeños detalles que se mueven con calma: el chip elegido se desliza, una línea dorada sube con lo que lees y la tarjeta que acabas de leer se queda y se suaviza.', 'Al abrir una noticia, el título (o la foto) crece hasta el lector; letra capital y un sol que se pone al final.', 'Guardar un plan suelta un pequeño sol, «Finde · 2», interruptores con sol (luna de noche) y un aviso suave al copiar un enlace. Con «reducir movimiento», nada se mueve.'],
      en: ['Small details that move calmly: the chosen chip glides, a gold line rises with what you read, and the card you just read stays and softens.', 'Opening a story, its title (or picture) grows into the reader; a drop cap and a sun that sets at the end.', 'Saving a plan lets out a small sun, “Weekend · 2”, switches with a sun (a moon at night) and a gentle note when you copy a link. With “reduce motion”, nothing moves.'],
      ca: ['Petits detalls que es mouen amb calma: el xip triat llisca, una línia daurada puja amb el que llegeixes i la targeta que acabes de llegir es queda i se suavitza.', 'En obrir una notícia, el títol (o la foto) creix fins al lector; lletra capital i un sol que es pon al final.', 'Desar un pla deixa anar un petit sol, «Cap de setmana · 2», interruptors amb sol (lluna de nit) i un avís suau en copiar un enllaç. Amb «reduir el moviment», res no es mou.'],
    },
  },
  {
    version: '0.17.1',
    quiet: true,
    notes: {
      es: ['Textos al día: My Space es lo bueno del mundo y, con tu ciudad, planes cerca de ti. Por qué existe tiene un sexto punto, «Y qué hacer cerca».'],
      en: ['Words brought up to date: My Space is the good in the world and, with your city, plans near you. Why it exists has a sixth point, “And what to do nearby”.'],
      ca: ['Textos al dia: My Space és el bo del món i, amb la teva ciutat, plans a prop teu. Per què existeix té un sisè punt, «I què fer a prop».'],
    },
  },
  {
    version: '0.17.0',
    notes: {
      es: ['Tres pestañas: Feed, Ciudad y Tú. En Tú está todo lo tuyo, ordenado: tu feed, tu ciudad, tu cielo, el idioma y la app.', 'Con los tuyos: pasa tu feed a alguien de casa con un enlace, y al compartir un plan del finde, el otro móvil puede añadirlo con un toque. Nada pasa por ningún servidor.', 'En Ciudad, el tiempo de cada día (y un aviso si puede llover el finde); y al terminar el día, una línea con tu plan de esta noche.'],
      en: ['Three tabs: Feed, City and You. You has everything that’s yours, in order: your feed, your city, your sky, language and the app.', 'With your people: pass your feed to someone at home with a link, and when you share a weekend plan, the other phone can add it with one tap. Nothing goes through any server.', 'In City, each day’s weather (and a word if it may rain at the weekend); and when you finish the day, a line with your plan for tonight.'],
      ca: ['Tres pestanyes: Feed, Ciutat i Tu. A Tu hi ha tot el que és teu, endreçat: el teu feed, la teva ciutat, el teu cel, l’idioma i l’app.', 'Amb els teus: passa el teu feed a algú de casa amb un enllaç, i quan comparteixis un pla del cap de setmana, l’altre mòbil el pot afegir amb un toc. Res no passa per cap servidor.', 'A Ciutat, el temps de cada dia (i un avís si pot ploure el cap de setmana); i en acabar el dia, una línia amb el teu pla d’aquesta nit.'],
    },
  },
  {
    version: '0.16.2',
    quiet: true,
    notes: {
      es: ['El icono de la pestaña sigue al cielo: el sol sobre el mar de día, un sol bajo y dorado al amanecer y al atardecer, y la luna de noche.'],
      en: ['The tab’s icon follows the sky: the sun over the sea by day, a low golden sun at dawn and dusk, and the moon at night.'],
      ca: ['La icona de la pestanya segueix el cel: el sol sobre el mar de dia, un sol baix i daurat a l’alba i al capvespre, i la lluna de nit.'],
    },
  },
  {
    version: '0.16.1',
    notes: {
      es: ['Más calma al abrir y al cerrar: Buenos días con un amanecer lento sobre Barcelona («Preparando tu día…») y Hecho por hoy con el sol hundiéndose en el mar y el tiempo de mañana.', 'Hora dorada y hora azul en el cielo; en Ciudad, el perfil de Barcelona enciende sus ventanas al anochecer; y el icono del tiempo junto a tu ciudad.', 'Al leer, «Leído hasta el mediodía»; y en Personalizar → Tu cielo puedes apagar el sol que te acompaña.'],
      en: ['Calmer opening and closing: Good morning with a slow sunrise over Barcelona (“Getting your day ready…”) and Done for today with the sun sinking into the sea and tomorrow’s weather.', 'Golden hour and blue hour in the sky; in City, Barcelona’s skyline lights its windows at dusk; and the weather’s icon next to your city.', 'While reading, “Read to midday”; and in Customize → Your sky you can switch off the sun that keeps you company.'],
      ca: ['Més calma en obrir i en tancar: Bon dia amb una sortida de sol lenta sobre Barcelona («Preparant el teu dia…») i Fet per avui amb el sol enfonsant-se al mar i el temps de demà.', 'Hora daurada i hora blava al cel; a Ciutat, el perfil de Barcelona encén les finestres al vespre; i la icona del temps al costat de la teva ciutat.', 'En llegir, «Llegit fins al migdia»; i a Personalitzar → El teu cel pots apagar el sol que t’acompanya.'],
    },
  },
  {
    version: '0.16.0',
    notes: {
      es: ['Un cielo vivo en toda la app: cada pantalla tiene su franja de cielo y la barra de abajo, el arco del día con el sol (o la luna) donde está ahora.', 'Con tu ciudad, el cielo trae el tiempo de verdad: nubes, lluvia o niebla, y la luna en su fase real. Si no hay respuesta, cielo despejado.', 'Buenos días con un amanecer la primera vez de cada mañana; al leer, el sol cruza su arco; y al terminar, se pone en el mar con el tiempo de mañana.'],
      en: ['A living sky across the app: every screen has its strip of sky, and the bottom bar the day’s arc with the sun (or the moon) where it is now.', 'With your city, the sky brings the real weather: clouds, rain or fog, and the moon in its real phase. With no answer, a clear sky.', 'Good morning with a sunrise on each morning’s first open; while reading, the sun crosses its arc; and at the end it sets into the sea with tomorrow’s weather.'],
      ca: ['Un cel viu a tota l’app: cada pantalla té la seva franja de cel i la barra de baix, l’arc del dia amb el sol (o la lluna) on és ara.', 'Amb la teva ciutat, el cel porta el temps de debò: núvols, pluja o boira, i la lluna en la seva fase real. Sense resposta, cel serè.', 'Bon dia amb una sortida de sol la primera vegada de cada matí; en llegir, el sol creua el seu arc; i en acabar, es pon al mar amb el temps de demà.'],
    },
  },
  {
    version: '0.15.1',
    notes: {
      es: ['El Feed vuelve a ser solo noticias: los planes de la ciudad viven ahora en la pestaña Ciudad, con enlaces a más planes al final de la semana.', '«Planes para» (solo, en pareja, con amigos) y el interruptor de la pestaña Ciudad están en Personalizar → Tu ciudad.', 'Textos más claros en Ciudad, y los títulos de las películas respetan los nombres propios («La Odisea»).'],
      en: ['The Feed is news only again: the city’s plans now live in the City tab, with links to more plans at the end of the week.', '“Plans for” (just me, for two, with friends) and the City tab switch are in Customize → Your city.', 'Clearer words in City, and film titles keep their proper names (“La Odisea”).'],
      ca: ['El Feed torna a ser només notícies: els plans de la ciutat viuen ara a la pestanya Ciutat, amb enllaços a més plans al final de la setmana.', '«Plans per a» (només jo, en parella, amb amics) i l’interruptor de la pestanya Ciutat són a Personalitzar → La teva ciutat.', 'Textos més clars a Ciutat, i els títols de les pel·lícules respecten els noms propis («La Odisea»).'],
    },
  },
  {
    version: '0.15.0',
    notes: {
      es: ['Nueva pestaña Ciudad (con Barcelona elegida): qué hacer esta semana y el finde, día a día. Cine en Phenomena y Glòries con sinopsis y horarios, conciertos, exposiciones y ferias, y como mucho dos sitios para comer.', 'Guarda lo que te apetezca y arma tu finde: compártelo en un mensaje o pásalo al calendario. Se queda solo en tu móvil.', '¿Planes en pareja o con amigos? Elígelo arriba y Ciudad te habla en plural.'],
      en: ['New City tab (with Barcelona picked): what’s on this week and at the weekend, day by day. Films at Phenomena and Glòries with synopses and times, concerts, exhibitions and fairs, and two places to eat at most.', 'Save what you fancy and build your weekend: share it in a message or add it to your calendar. It stays on your phone.', 'Plans for two or with friends? Pick it at the top.'],
      ca: ['Nova pestanya Ciutat (amb Barcelona triada): què fer aquesta setmana i el cap de setmana, dia a dia. Cinema a Phenomena i Glòries amb sinopsi i horaris, concerts, exposicions i fires, i com a molt dos llocs per menjar.', 'Desa el que et vingui de gust i munta el cap de setmana: comparteix-lo en un missatge o passa’l al calendari. Es queda només al teu mòbil.', 'Plans en parella o amb amics? Tria-ho a dalt i Ciutat et parla en plural.'],
    },
  },
  {
    version: '0.14.0',
    notes: {
      es: ['Tu ciudad (en Personalizar): fuentes de Barcelona, tres planes tranquilos cada lunes y jueves, y un cielo que sigue el amanecer y el atardecer reales.', 'El tiempo del día es más honesto: un resumen corto cuenta lo que tardas en leerlo («Breve»), no 2 minutos.', 'Hasta 6 imágenes al día, repartidas por el feed, con fotos nuevas de la NASA, el ESO y el Hubble.'],
      en: ['Your city (in Customize): sources from Barcelona, three calm plans every Monday and Thursday, and a sky that follows the real sunrise and sunset.', 'The day’s time is more honest: a short preview counts as what it takes to read (“Short”), not 2 minutes.', 'Up to 6 pictures a day, spread through the feed, with new ones from NASA, ESO and Hubble.'],
      ca: ['La teva ciutat (a Personalitzar): fonts de Barcelona, tres plans tranquils cada dilluns i dijous, i un cel que segueix la sortida i la posta de sol reals.', 'El temps del dia és més honest: un resum curt compta el que trigues a llegir-lo («Breu»), no 2 minuts.', 'Fins a 6 imatges al dia, repartides pel feed, amb fotos noves de la NASA, l’ESO i el Hubble.'],
    },
  },
  {
    version: '0.13.0',
    notes: {
      es: ['Contamos visitas a la web de forma anónima y sin cookies (Vercel Analytics), para saber si My Space le sirve a alguien. Nunca qué lees: eso sigue solo en tu móvil.'],
      en: ['We now count visits to the site anonymously and without cookies (Vercel Analytics), to know whether My Space helps anyone. Never what you read: that stays on your phone.'],
      ca: ['Comptem visites al web de manera anònima i sense galetes (Vercel Analytics), per saber si My Space serveix a algú. Mai què llegeixes: això continua només al teu mòbil.'],
    },
  },
  {
    version: '0.12.3',
    notes: {
      es: ['Arreglado: con el móvil en modo oscuro, los textos sobre el cielo (filtros, «Quedan…», «Terminar por hoy») se veían mal de día.', 'Arreglado: la regla de 50 palabras escondía artículos buenos que solo traen resumen. Vuelven al feed.'],
      en: ['Fixed: with your phone in dark mode, text on the sky (filters, “left for today”, “Finish for today”) was hard to see by day.', 'Fixed: the 50-word rule was hiding good articles that only come with a summary. They’re back.'],
      ca: ['Arreglat: amb el mòbil en mode fosc, els textos sobre el cel (filtres, «Queden…», «Acabar per avui») es veien malament de dia.', 'Arreglat: la regla de 50 paraules amagava articles bons que només porten resum. Tornen al feed.'],
    },
  },
  {
    version: '0.12.2',
    notes: {
      es: ['Los resúmenes empiezan por la noticia: sin la línea de autor («Por…») ni el «La entrada… se publicó primero en…» del final.'],
      en: ['Summaries start with the news: no author line (“By…”) and no “The post… appeared first on…” at the end.'],
      ca: ['Els resums comencen per la notícia: sense la línia d’autor («Per…») ni el «L’entrada… es va publicar primer a…» del final.'],
    },
  },
  {
    version: '0.12.1',
    notes: {
      es: ['«Escuchar el feed de hoy» ahora se ve bien con el móvil en modo oscuro y el cielo claro de la mañana.'],
      en: ['“Listen to today’s feed” is now easy to see with your phone in dark mode under the light morning sky.'],
      ca: ['«Escoltar el feed d’avui» ara es veu bé amb el mòbil en mode fosc i el cel clar del matí.'],
    },
  },
  {
    version: '0.12.0',
    notes: {
      es: ['Escucha el feed de hoy: el móvil te lo cuenta como un resumen tranquilo, cosa a cosa. Lo que escuchas cuenta como visto.', 'Fuera los artículos casi vacíos: si no hay al menos 50 palabras que leer, no entran en el feed.'],
      en: ['Listen to today’s feed: your phone reads it as a calm briefing, one thing at a time. What you hear counts as seen.', 'No more near-empty articles: under 50 words to read, they stay out of the feed.'],
      ca: ['Escolta el feed d’avui: el mòbil te l’explica com un resum tranquil, cosa a cosa. El que escoltes compta com a vist.', 'Fora els articles gairebé buits: si no hi ha almenys 50 paraules per llegir, no entren al feed.'],
    },
  },
  {
    version: '0.11.0',
    notes: {
      es: ['Escucha los artículos: toca «Escuchar» bajo el título y el móvil te los lee, párrafo a párrafo.', 'Usa la voz de tu teléfono, sin internet extra. Deja la pantalla encendida mientras escuchas.'],
      en: ['Listen to articles: tap “Listen” under the title and your phone reads it to you, paragraph by paragraph.', 'It uses your phone’s own voice. Keep the screen on while you listen.'],
      ca: ['Escolta els articles: toca «Escoltar» sota el títol i el mòbil te’ls llegeix, paràgraf a paràgraf.', 'Fa servir la veu del teu telèfon. Deixa la pantalla encesa mentre escoltes.'],
    },
  },
  {
    version: '0.10.0',
    notes: {
      es: ['Comparte lo que lees con un toque, o comparte My Space desde Más.', '«Terminar por hoy» al final del feed, para cerrar el día sin abrirlo todo.', 'En «Quién lo hace» puedes sugerir una fuente o avisar de un fallo.'],
      en: ['Share what you read in one tap, or share My Space from More.', '“Finish for today” at the end of the feed, to close the day without opening everything.', 'In “Who makes it” you can suggest a source or report a bug.'],
      ca: ['Comparteix el que llegeixes amb un toc, o comparteix My Space des de Més.', '«Acabar per avui» al final del feed, per tancar el dia sense obrir-ho tot.', 'A «Qui el fa» pots suggerir una font o avisar d’un error.'],
    },
  },
  {
    version: '0.9.3',
    notes: {
      es: ['Más, reordenado: tu móvil, sobre My Space y tus datos, cada cosa en un solo sitio.', '«Añadir una fuente» ahora está en Personalizar, junto a Fuentes.'],
      en: ['More, reorganised: your phone, about My Space and your data, each thing in one place.', '“Add a source” now lives in Customize, next to Sources.'],
      ca: ['Més, reordenat: el teu mòbil, sobre My Space i les teves dades, cada cosa en un sol lloc.', '«Afegir una font» ara és a Personalitzar, al costat de Fonts.'],
    },
  },
  {
    version: '0.9.2',
    notes: {
      es: ['Algo cuenta como visto solo cuando lo abres: pasar de largo ya no lo marca.', 'Al cerrar el día, una forma tranquila de volver al feed de hoy.'],
      en: ['Something counts as seen only when you open it: scrolling past no longer marks it.', 'When the day is done, a quiet way back to today’s feed.'],
      ca: ['Una cosa compta com a vista només quan l’obres: passar de llarg ja no la marca.', 'En tancar el dia, una manera tranquil·la de tornar al feed d’avui.'],
    },
  },
  {
    version: '0.9.1',
    notes: {
      es: ['Cuando cambias algo en Personalizar, tu feed se prepara con calma: sale el sol (o la luna) sobre el mar y luego llegan las tarjetas.'],
      en: ['When you change something in Customize, your feed is prepared calmly: the sun (or the moon) rises over the sea, then the cards arrive.'],
      ca: ['Quan canvies alguna cosa a Personalitzar, el feed es prepara amb calma: surt el sol (o la lluna) sobre el mar i després arriben les targetes.'],
    },
  },
  {
    version: '0.9.0',
    notes: {
      es: [
        'De noche, toda la app se oscurece con el cielo (y si tu móvil está en modo oscuro). Lectura más cómoda: títulos con serifa, una sola etiqueta por tarjeta y una línea de progreso al leer.',
        '14 intereses: nuevos Naturaleza, Espacio, Mente y bienestar, Historia, Arte, Música y Lugares, con unas 20 fuentes nuevas (también en catalán).',
        'Al empezar eliges primero tus temas. Fuentes muestra cómo va cada una, y en Acerca de verás cómo elegimos las fuentes.',
      ],
      en: [
        'At night the whole app goes dark with the sky (and when your phone is in dark mode). Easier reading: serif titles, one label per card and a progress line while you read.',
        '14 interests: new Nature, Space, Mind & wellbeing, History, Art, Music and Places, with about 20 new sources (Catalan ones too).',
        'You pick your topics first when you start. Sources shows how each one is doing, and About explains how we choose them.',
      ],
      ca: [
        'De nit, tota l’app s’enfosqueix amb el cel (i si el mòbil és en mode fosc). Lectura més còmoda: títols amb serif, una sola etiqueta per targeta i una línia de progrés en llegir.',
        '14 interessos: nous Natura, Espai, Ment i benestar, Història, Art, Música i Llocs, amb unes 20 fonts noves (també en català).',
        'En començar tries primer els teus temes. Fonts mostra com va cadascuna, i a Sobre veuràs com triem les fonts.',
      ],
    },
  },
  {
    version: '0.8.1',
    notes: {
      es: ['Vuelven los vídeos: cada día tiene su hueco para 1 o 2, como las imágenes, y ya no se cuelan Shorts.'],
      en: ['Videos are back: each day keeps a place for 1 or 2, like pictures, and no more Shorts sneaking in.'],
      ca: ['Tornen els vídeos: cada dia té lloc per a 1 o 2, com les imatges, i ja no s’hi colen Shorts.'],
    },
  },
  {
    version: '0.8.0',
    notes: {
      es: [
        'Más accesible: cada pantalla se anuncia al lector de pantalla, los títulos en otro idioma se leen bien y todo cabe con letra grande.',
        'Textos más cortos y claros, y un cielo que siempre se lee bien, a cualquier hora.',
      ],
      en: [
        'More accessible: each screen is announced to screen readers, titles in other languages are read correctly and everything fits with large text.',
        'Shorter, clearer copy, and a sky that stays readable at any hour.',
      ],
      ca: [
        'Més accessible: cada pantalla s’anuncia al lector de pantalla, els títols en altres idiomes es llegeixen bé i tot hi cap amb lletra gran.',
        'Textos més curts i clars, i un cel que sempre es llegeix bé, a qualsevol hora.',
      ],
    },
  },
  {
    version: '0.7.0',
    notes: {
      es: [
        'Tu inicio tiene cielo: amanecer, día, atardecer y noche según la hora, con sol, luna, nubes y estrellas.',
        'Al hacer scroll, las tarjetas pasan por encima del cielo; las olas se mueven despacio en el horizonte.',
      ],
      en: [
        'Your home has a sky now: dawn, day, sunset and night by the hour, with sun, moon, clouds and stars.',
        'As you scroll, the cards slide over the sky; the waves drift slowly along the horizon.',
      ],
      ca: [
        'El teu inici té cel: alba, dia, posta i nit segons l’hora, amb sol, lluna, núvols i estrelles.',
        'En fer scroll, les targetes passen per sobre del cel; les onades es mouen a poc a poc a l’horitzó.',
      ],
    },
  },
  {
    version: '0.6.0',
    notes: {
      es: [
        'Nuevo en Personalizar: “Intereses”. Activa o desactiva temas como Ciencia, Planeta o Cultura.',
        'Nuevo tema: Videojuegos (desactivado al principio): cómo se hacen los juegos y su cultura, sin guías ni polémicas.',
      ],
      en: [
        'New in Customize: “Interests”. Switch topics like Science, Planet or Culture on or off.',
        'New topic: Videogames (off to start): how games are made and their culture, no guides or drama.',
      ],
      ca: [
        'Nou a Personalitzar: “Interessos”. Activa o desactiva temes com Ciència, Planeta o Cultura.',
        'Nou tema: Videojocs (desactivat al principi): com es fan els jocs i la seva cultura, sense guies ni polèmiques.',
      ],
    },
  },
  {
    version: '0.5.1',
    notes: {
      es: ['Hemos quitado los accesos a Instagram y TikTok: My Space es tu rato tranquilo, sin puertas a feeds infinitos.'],
      en: ['We removed the Instagram and TikTok shortcuts: My Space is your calm moment, with no doors to endless feeds.'],
      ca: ['Hem tret els accessos a Instagram i TikTok: My Space és la teva estona tranquil·la, sense portes a feeds infinits.'],
    },
  },
  {
    version: '0.5.0',
    notes: {
      es: [
        'Más acogedor: un saludo según la hora y colores que se templan a lo largo del día.',
        'Las tarjetas llegan con suavidad y el punto se convierte en ✓ al verlas.',
        'Al terminar, el sol se pone sobre el mar y salen las estrellas.',
      ],
      en: [
        'Cosier: a greeting for the time of day and colours that warm up as the day goes on.',
        'Cards arrive gently, and the dot turns into a ✓ once you’ve seen them.',
        'When you finish, the sun sets over the sea and the stars come out.',
      ],
      ca: [
        'Més acollidor: una salutació segons l’hora i colors que s’escalfen al llarg del dia.',
        'Les targetes arriben amb suavitat i el punt es converteix en ✓ quan les veus.',
        'En acabar, el sol es pon sobre el mar i surten les estrelles.',
      ],
    },
  },
  {
    version: '0.4.0',
    notes: {
      es: [
        'Aviso discreto cuando hay una nueva versión, sin cortarte la lectura.',
        '“Ocultado hoy” en Filtros: mira qué ha apartado el filtro y por qué.',
        'Los vídeos muestran su duración real, y “¿No te interesa?” quita una fuente.',
      ],
      en: [
        'A quiet notice when a new version is ready, without interrupting your reading.',
        '“Hidden today” in Filters: see what the filter set aside and why.',
        'Videos show their real length, and “Not interested?” removes a source.',
      ],
      ca: [
        'Avís discret quan hi ha una versió nova, sense tallar-te la lectura.',
        '“Amagat avui” a Filtres: mira què ha apartat el filtre i per què.',
        'Els vídeos mostren la durada real, i “No t’interessa?” treu una font.',
      ],
    },
  },
]

export const APP_VERSION = CHANGELOG[0].version

/** Compares "1.2.3" versions: negative if a < b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0)
  return 0
}

/** Changelog entries newer than the version the person last saw (at most 2). */
export function notesSince(lastSeen: string | null): typeof CHANGELOG {
  if (!lastSeen) return CHANGELOG.slice(0, 1)
  return CHANGELOG.filter((e) => compareVersions(e.version, lastSeen) > 0).slice(0, 2)
}

/** v0.17: entries worth the one-time card on the feed (small releases are quiet). */
// v0.20.2: pick the loud entries first, then the newest two — two quiet patches on top must not hide the release before them.
export const loudNotesSince = (lastSeen: string | null) =>
  lastSeen ? CHANGELOG.filter((e) => !e.quiet && compareVersions(e.version, lastSeen) > 0).slice(0, 2) : CHANGELOG.filter((e) => !e.quiet).slice(0, 1)

/** Whether Novedades has something not seen yet that's worth a dot. */
export function hasUnreadNotes(lastSeen: string | null): boolean {
  return lastSeen !== null && lastSeen !== APP_VERSION && CHANGELOG.some((e) => !e.quiet && compareVersions(e.version, lastSeen) > 0)
}

