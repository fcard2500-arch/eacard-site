// Textos dos gêmeos digitais em inglês e espanhol. Português fica no próprio código de cada cena.
// Uso: ?lang=en ou ?lang=es na URL.
export const LANG = (new URLSearchParams(location.search).get('lang') || 'pt').slice(0, 2);
export const LOCALE = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' }[LANG] || 'pt-BR';

const T = {
  refinaria: {
    en: {
      marca: 'Digital twin · Distillation unit', em: 'REAL-TIME SIMULATION', ia: 'Smart analysis ',
      kpis: ['Throughput', 'Distillate yield', 'Specific energy', 'Availability'],
      leg: ['normal', 'warning', 'alarm', 'Virtual refinery with simulated data, for demonstration.'],
      tags: {
        'TI-101': 'Furnace outlet temperature', 'AI-103': 'O₂ in flue gas', 'FI-104': 'Fuel gas flow',
        'TI-111': 'T-101 top temperature', 'PI-112': 'T-101 top pressure', 'FI-113': 'Reflux flow',
        'LI-114': 'T-101 bottom level', 'DI-115': 'Naphtha density at 20 °C', 'LI-201': 'TK-201 level · crude',
        'LI-202': 'TK-202 level · diesel', 'DI-203': 'Diesel density at 20 °C', 'FI-204': 'Shipping flow',
        'JI-401': 'Active demand · VILI', 'PF-402': 'Power factor · VILI', 'EI-403': 'Energy per m³ processed',
        'VI-501': 'Pump P-101A vibration', 'TI-502': 'Pump P-101A bearing temp.',
      },
      cenas: [
        ['Overview', 'Throughput of 52,300 m³/day, 97.8% of capacity. Distillate yield 1.4 points above the shift target. No active operating constraints.'],
        ['Furnace', 'Excess O₂ in the furnace at 4.1% (ideal range 2.5 to 3%). Trimming combustion air saves about 3.2% of fuel gas with no change in outlet temperature.'],
        ['Distillation', 'Top temperature rose 2.6 °C in 20 min and naphtha density followed. Setting reflux to 186 m³/h keeps naphtha on spec.'],
        ['Tanks', 'At the current rate, TK-202 (diesel) reaches 85% in 6 hours. Schedule a 4,800 m³ shipment next shift so the unit throughput is not limited.'],
        ['Energy · VILI', 'Demand at 18.4 MW, 92% of contracted, power factor 0.96. Specific energy of 11.8 kWh per m³ processed, 4% below the monthly average.'],
        ['Maintenance', 'Pump P-101A vibration rose 38% in 7 days and bearing temperature is following. Likely bearing failure in 12 days: open a work order and switch to P-101B.'],
      ],
    },
    es: {
      marca: 'Gemelo digital · Unidad de destilación', em: 'SIMULACIÓN EN TIEMPO REAL', ia: 'Análisis inteligente ',
      kpis: ['Carga procesada', 'Rendimiento de destilados', 'Energía específica', 'Disponibilidad'],
      leg: ['normal', 'atención', 'alarma', 'Refinería virtual con datos simulados, para demostración.'],
      tags: {
        'TI-101': 'Temperatura de salida del horno', 'AI-103': 'O₂ en gases de combustión', 'FI-104': 'Caudal de gas combustible',
        'TI-111': 'Temperatura de tope T-101', 'PI-112': 'Presión de tope T-101', 'FI-113': 'Caudal de reflujo',
        'LI-114': 'Nivel de fondo T-101', 'DI-115': 'Densidad de la nafta a 20 °C', 'LI-201': 'Nivel TQ-201 · crudo',
        'LI-202': 'Nivel TQ-202 · diésel', 'DI-203': 'Densidad del diésel a 20 °C', 'FI-204': 'Caudal de despacho',
        'JI-401': 'Demanda activa · VILI', 'PF-402': 'Factor de potencia · VILI', 'EI-403': 'Energía por m³ procesado',
        'VI-501': 'Vibración bomba P-101A', 'TI-502': 'Temperatura cojinete P-101A',
      },
      cenas: [
        ['Visión general', 'Carga de 52.300 m³/día, 97,8% de la capacidad. Rendimiento de destilados 1,4 puntos por encima de la meta del turno. Ninguna restricción operativa activa.'],
        ['Horno', 'Exceso de O₂ en el horno en 4,1% (rango ideal de 2,5 a 3%). Reducir el aire de combustión ahorra cerca del 3,2% de gas combustible sin cambiar la temperatura de salida.'],
        ['Destilación', 'La temperatura de tope subió 2,6 °C en 20 min y la densidad de la nafta la acompañó. Ajustar el reflujo a 186 m³/h mantiene la nafta dentro de especificación.'],
        ['Tanques', 'Al ritmo actual, el TQ-202 (diésel) llega al 85% en 6 horas. Programar un despacho de 4.800 m³ en el próximo turno para no limitar la carga de la unidad.'],
        ['Energía · VILI', 'Demanda en 18,4 MW, 92% de la contratada, con factor de potencia 0,96. Energía específica de 11,8 kWh por m³ procesado, 4% por debajo del promedio del mes.'],
        ['Mantenimiento', 'La vibración de la bomba P-101A subió 38% en 7 días y la temperatura del cojinete la acompaña. Falla probable del rodamiento en 12 días: abrir orden de trabajo y transferir a la P-101B.'],
      ],
    },
  },
  cabos: {
    en: {
      marca: 'Digital twin · Aluminium cable manufacturing', em: 'REAL-TIME SIMULATION', ia: 'Smart analysis ',
      kpis: ['Shift ends in', 'Shift forecast · target 124 t', 'Plant OEE', 'Energy per tonne'],
      leg: ['normal', 'warning', 'alarm', 'Virtual plant with simulated data, for demonstration.'],
      un: { falhas: 'faults' },
      tags: {
        'TI-101': 'Melt temperature · holding furnace', 'AI-102': 'Dissolved hydrogen', 'FI-103': 'Natural gas · melting furnace',
        'SI-201': 'Casting wheel speed', 'FI-203': 'Wheel cooling water', 'TI-202': 'Rolling mill entry temperature',
        'TI-301': 'Rod exit temperature', 'WI-401': '9.5 mm rod output', 'SI-501': 'Drawing machine exit speed',
        'XI-502': 'Wire diameter · laser gauge', 'YI-503': 'Die life · pass 9', 'WT-504': 'Tension at pass 9',
        'TI-505': 'Emulsion temperature', 'TI-701': 'XLPE melt temperature', 'PI-702': 'Crosshead pressure',
        'XI-703': 'Insulation thickness · X-ray', 'EI-704': 'Insulation eccentricity', 'QI-801': 'Spark tester faults · 18 km',
        'LI-802': 'Reel length · 2,000 m', 'SI-803': 'Insulation line speed',
      },
      cenas: [
        ['Overview', 'End-of-shift forecast: 118.6 t against a 124 t target, with 2 h 40 min to go. CRONOS cross-checked data from all five stages and found three actions that recover 4.9 t before the shift closes.'],
        ['Melting', 'The melt is 22 °C hotter than the wheel needs. Lowering the setpoint to 720 °C cuts gas by about 1.2% per tonne, with no risk of freezing in the launder. Dissolved hydrogen within limit.'],
        ['Casting and rolling', 'Rolling mill entry temperature swings ±12 °C and tracks the wheel cooling water flow. Stabilising cooling ring 3 reduces rod surface defects and frees +0.4 t/h: 1.1 t by the end of the shift.'],
        ['Wire drawing', 'Pass 9 die at 84% of its life and tension up 7% in the last hour. Chance of wire break in the next 2 h: 38%. Changing the die at the next reel change (6 min) avoids a stop of about 35 min: +2.1 t this shift.'],
        ['XLPE insulation', 'X-ray shows insulation 0.12 mm above target and 6% eccentricity. Centring the die and running on target saves 3.8% of XLPE compound, about 410 kg by the end of the shift, within the standard.'],
        ['Quality and shipping', 'The spark tester logged 2 faults in 18 km, both right after the splice of lot 2241. Segregating 600 m and releasing the rest avoids reworking 17.4 km (1.7 t) and secures tomorrow\'s shipment.'],
      ],
    },
    es: {
      marca: 'Gemelo digital · Fabricación de cables de aluminio', em: 'SIMULACIÓN EN TIEMPO REAL', ia: 'Análisis inteligente ',
      kpis: ['Fin del turno en', 'Proyección del turno · meta 124 t', 'OEE de la planta', 'Energía por tonelada'],
      leg: ['normal', 'atención', 'alarma', 'Planta virtual con datos simulados, para demostración.'],
      un: { falhas: 'fallas' },
      tags: {
        'TI-101': 'Temperatura del baño · horno de espera', 'AI-102': 'Hidrógeno disuelto', 'FI-103': 'Gas natural · horno de fusión',
        'SI-201': 'Velocidad de la rueda de colada', 'FI-203': 'Agua de enfriamiento de la rueda', 'TI-202': 'Temperatura de entrada del laminador',
        'TI-301': 'Temperatura del alambrón a la salida', 'WI-401': 'Producción de alambrón 9,5 mm', 'SI-501': 'Velocidad de salida de la trefiladora',
        'XI-502': 'Diámetro del alambre · medidor láser', 'YI-503': 'Vida útil de la hilera · paso 9', 'WT-504': 'Tracción en el paso 9',
        'TI-505': 'Temperatura de la emulsión', 'TI-701': 'Temperatura de la masa XLPE', 'PI-702': 'Presión en el cabezal',
        'XI-703': 'Espesor del aislamiento · rayos X', 'EI-704': 'Excentricidad del aislamiento', 'QI-801': 'Fallas en el chispómetro · 18 km',
        'LI-802': 'Metraje de la bobina · 2.000 m', 'SI-803': 'Velocidad de la línea de aislamiento',
      },
      cenas: [
        ['Visión general', 'Proyección de fin de turno: 118,6 t frente a una meta de 124 t, faltando 2 h 40 min. CRONOS cruzó los datos de las cinco etapas y encontró tres acciones que recuperan 4,9 t antes del cierre del turno.'],
        ['Fusión', 'El baño está 22 °C por encima de lo que necesita la rueda. Bajar el setpoint a 720 °C reduce el gas cerca del 1,2% por tonelada, sin riesgo de solidificación en la canaleta. Hidrógeno disuelto dentro del límite.'],
        ['Colada y laminación', 'La temperatura de entrada del laminador oscila ±12 °C y sigue el caudal de agua de la rueda. Estabilizar el anillo de enfriamiento 3 reduce los defectos de superficie del alambrón y libera +0,4 t/h: 1,1 t hasta el fin del turno.'],
        ['Trefilado', 'Hilera del paso 9 con 84% de su vida útil y tracción subiendo 7% en la última hora. Probabilidad de rotura del alambre en las próximas 2 h: 38%. Cambiar la hilera en el próximo cambio de bobina (6 min) evita una parada de unos 35 min: +2,1 t en el turno.'],
        ['Aislamiento XLPE', 'Los rayos X muestran aislamiento 0,12 mm por encima del objetivo y excentricidad del 6%. Centrar la matriz y trabajar en el objetivo ahorra 3,8% de compuesto XLPE, cerca de 410 kg hasta el fin del turno, dentro de la norma.'],
        ['Calidad y despacho', 'El chispómetro registró 2 fallas en 18 km, ambas justo después del empalme del lote 2241. Segregar 600 m y liberar el resto evita reprocesar 17,4 km (1,7 t) y asegura el despacho de mañana.'],
      ],
    },
  },
};

export function traduzirTags(demo, TAGS) {
  const t = T[demo] && T[demo][LANG];
  if (!t) return;
  document.documentElement.lang = LANG;
  for (const [k, d] of Object.entries(t.tags)) if (TAGS[k]) TAGS[k].d = d;
  if (t.un) for (const tg of Object.values(TAGS)) if (t.un[tg.un]) tg.un = t.un[tg.un];
  const q = s => document.querySelector(s);
  q('.marca span').textContent = t.marca;
  q('.marca em').textContent = t.em;
  q('.insight .h').firstChild.nodeValue = t.ia;
  document.querySelectorAll('.kpi > span').forEach((el, i) => { el.textContent = t.kpis[i]; });
  document.querySelectorAll('.leg > span').forEach((el, i) => { el.lastChild.nodeValue = t.leg[i]; });
}

export function traduzirCenas(demo, CENAS) {
  const t = T[demo] && T[demo][LANG];
  if (t) CENAS.forEach((c, i) => { [c.n, c.txt] = t.cenas[i]; });
}
