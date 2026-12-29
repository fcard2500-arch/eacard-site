/* Motor de cálculo das ferramentas técnicas EACARD. Sem dependências e sem envio de dados.
   Arco elétrico: método IEEE 1584-2018.
   Portado de github.com/LiaungYip/arcflash, Copyright (c) 2022 Li-aung Yip, licença MIT
   (o texto completo da licença está em LICENCA-MIT-arcflash.txt e deve acompanhar este arquivo). */
const Motor = (() => {
  // Correntes: polinômio comum às tabelas 1, 3, 4 e 5, do grau 7 ao 1; na tabela 1 o último termo é a constante.
  const P = {
    A: [0, 0, -4.783e-9, 1.962e-6, -0.000229, 0.003141, 1.092],
    B: [-1.557e-12, 4.556e-10, -4.186e-8, 8.346e-7, 5.482e-5, -0.003191, 0.9729],
    C: [0, 0, -5.767e-9, 2.524e-6, -0.00034, 0.01187, 1.013],
    D: [0, -9.204e-11, 2.901e-8, -3.262e-6, 0.0001569, -0.004003, 0.9825],
    E: [0, 0, -5.382e-9, 2.316e-6, -0.000302, 0.0091, 0.9725],
    F: [0, 0, 4.859e-10, -1.814e-7, -9.128e-6, -0.0007, 0.9881],
    G: [0, -5.043e-11, 2.233e-8, -3.046e-6, 0.000116, -0.001145, 0.9839],
    H: [0, 0, -3.895e-9, 1.641e-6, -0.000197, 0.002615, 1.1],
    I: [0, 0, 7.859e-10, -1.914e-7, -9.128e-6, -0.0007, 0.9981]
  };
  // Para 600, 2700 e 14300 V: polinômio, [k1,k2,k3] da corrente e [k1,k2,k3,k11,k12,k13] da energia.
  const K = {
    VCB: [['A', [-0.04287, 1.035, -0.083], [0.753364, 0.566, 1.752636, 0, -1.598, 0.957]],
          ['B', [0.0065, 1.001, -0.024], [2.40021, 0.165, 0.354202, 0, -1.569, 0.9778]],
          ['B', [0.005795, 1.015, -0.011], [3.825917, 0.11, -0.999749, 0, -1.568, 0.99]]],
    VCBB: [['C', [-0.017432, 0.98, -0.05], [3.068459, 0.26, -0.098107, -0.06, -1.809, 1.19]],
           ['D', [0.002823, 0.995, -0.0125], [3.870592, 0.185, -0.736618, 0, -1.742, 1.09]],
           ['D', [0.014827, 1.01, -0.01], [3.644309, 0.215, -0.585522, 0, -1.677, 1.06]]],
    HCB: [['E', [0.054922, 0.988, -0.11], [4.073745, 0.344, -0.370259, 0, -2.03, 1.036]],
          ['F', [0.001011, 1.003, -0.0249], [3.486391, 0.177, -0.193101, 0.027, -1.723, 1.055]],
          ['G', [0.008693, 0.999, -0.02], [3.044516, 0.125, 0.245106, 0, -1.655, 1.084]]],
    VOA: [['A', [0.043785, 1.04, -0.18], [0.679294, 0.746, 1.222636, 0, -1.598, 0.997]],
          ['B', [-0.02395, 1.006, -0.0188], [3.880724, 0.105, -1.906033, 0, -1.515, 1.115]],
          ['B', [0.005371, 1.0102, -0.029], [3.405454, 0.12, -0.93245, 0, -1.534, 0.979]]],
    HOA: [['H', [0.111147, 1.008, -0.24], [3.470417, 0.465, -0.261863, 0, -1.99, 1.04]],
          ['I', [0.000435, 1.006, -0.038], [3.616266, 0.149, -0.761561, 0, -1.639, 1.078]],
          ['I', [0.000904, 0.999, -0.02], [2.04049, 0.177, 1.005092, -0.05, -1.633, 1.151]]]
  };
  const VAR = {
    VCB: [0, -0.0000014269, 0.000083137, -0.0019382, 0.022366, -0.12645, 0.30226],
    VCBB: [1.138e-6, -6.0287e-5, 0.0012758, -0.013778, 0.080217, -0.24066, 0.33524],
    HCB: [0, -3.097e-6, 0.00016405, -0.0033609, 0.033308, -0.16182, 0.34627],
    VOA: [9.5606e-7, -5.1543e-5, 0.0011161, -0.01242, 0.075125, -0.23584, 0.33696],
    HOA: [0, -3.1555e-6, 0.0001682, -0.0034607, 0.034124, -0.1599, 0.34629]
  };
  const CAIXA = {
    tipica: { VCB: [-0.000302, 0.03441, 0.4325], VCBB: [-0.0002976, 0.032, 0.479], HCB: [-0.0001923, 0.01935, 0.6899] },
    rasa: { VCB: [0.002222, -0.02556, 0.6222], VCBB: [-0.002778, 0.1194, -0.2778], HCB: [-0.0005556, 0.03722, 0.4778] }
  };
  const poli = (c, x) => c.reduce((s, k) => s * x + k, 0), lg = Math.log10;
  const aberto = ec => ec === 'VOA' || ec === 'HOA';

  function limites(p) {
    const e = [], bt = p.v <= 0.6, f = (c, m) => c || e.push(m);
    for (const k of ['v', 'ibf', 'g', 'd']) if (!(p[k] > 0)) return ['Preencha todos os campos com números maiores que zero.'];
    if (!aberto(p.ec) && !(p.h > 0 && p.w > 0 && p.dep > 0)) return ['Informe as dimensões do invólucro.'];
    f(p.v >= 0.208 && p.v <= 15, 'Tensão fora da faixa do método: 208 V a 15 kV.');
    f(bt ? p.ibf >= 0.5 && p.ibf <= 106 : p.ibf >= 0.2 && p.ibf <= 65, bt ? 'Curto-circuito fora da faixa: 0,5 a 106 kA até 600 V.' : 'Curto-circuito fora da faixa: 0,2 a 65 kA acima de 600 V.');
    f(bt ? p.g >= 6.35 && p.g <= 76.2 : p.g >= 19.05 && p.g <= 254, bt ? 'Distância entre eletrodos fora da faixa: 6,35 a 76,2 mm até 600 V.' : 'Distância entre eletrodos fora da faixa: 19,05 a 254 mm acima de 600 V.');
    f(p.d >= 305, 'Distância de trabalho abaixo do mínimo do método: 305 mm.');
    if (!aberto(p.ec)) f(p.w >= 4 * p.g, 'A largura do invólucro precisa ter ao menos 4 vezes a distância entre eletrodos.');
    return e;
  }

  function fatorCaixa(p) {
    if (aberto(p.ec)) return { cf: 1, tipo: 'aberto' };
    const rasa = p.v < 0.6 && p.h < 508 && p.w < 508 && p.dep <= 203.2;
    const [A, B] = { VCB: [4, 20], VCBB: [10, 24], HCB: [10, 22] }[p.ec];
    const eq = x => (660.4 + (Math.min(x, 1244.6) - 660.4) * (p.v + A) / B) / 25.4;
    const lado = (x, altVCB) => x < 508 ? (rasa ? 0.03937 * x : 20) : x <= 660.4 ? 0.03937 * x : altVCB ? (x <= 1244.6 ? 0.03937 * x : 49) : eq(x);
    const ees = (lado(p.h, p.ec === 'VCB') + lado(p.w, false)) / 2;
    const b = poli(CAIXA[rasa ? 'rasa' : 'tipica'][p.ec], ees);
    return { cf: rasa ? 1 / b : b, tipo: rasa ? 'raso' : 'típico', ees };
  }

  // v kV, ibf kA, g/d/h/w/dep mm, t ms. Devolve corrente (kA), energia (J/cm² e cal/cm²) e limite (mm).
  function arco(p, reduzido) {
    const erros = limites(p); if (erros.length) return { erros };
    const { cf, tipo } = fatorCaixa(p), varCf = poli(VAR[p.ec], p.v), red = reduzido ? 1 - 0.5 * varCf : 1;
    const I = K[p.ec].map(([q, c]) => 10 ** (c[0] + c[1] * lg(p.ibf) + c[2] * lg(p.g)) * poli(P[q], p.ibf));
    const energia = (n, ia, i600) => {
      const [q, , e] = K[p.ec][n];
      return 12.552 / 50 * p.t * 10 ** (e[0] + e[1] * lg(p.g) + e[2] * (i600 ?? ia) / (poli(P[q], p.ibf) * p.ibf) + e[3] * lg(p.ibf) + e[5] * lg(ia) - lg(cf) + e[4] * lg(p.d));
    };
    const lim = (n, E) => p.d * (5.0208 / E) ** (1 / K[p.ec][n][2][4]);
    const interp = ([a, b, c]) => {
      const x1 = (b - a) / 2.1 * (p.v - 2.7) + b, x2 = (c - b) / 11.6 * (p.v - 14.3) + c;
      return p.v > 2.7 ? x2 : (x1 * (2.7 - p.v) + x2 * (p.v - 0.6)) / 2.1;
    };
    let iarc, E, las;
    if (p.v <= 0.6) {
      iarc = red / Math.sqrt((0.6 / p.v) ** 2 * (1 / I[0] ** 2 - (0.36 - p.v ** 2) / (0.36 * p.ibf ** 2)));
      E = energia(0, iarc, I[0]); las = lim(0, E);
    } else {
      const ir = I.map(x => x * red), es = ir.map((x, n) => energia(n, x));
      iarc = interp(ir); E = interp(es); las = interp(es.map((x, n) => lim(n, x)));
    }
    return { erros, iarc, joule: E, cal: E / 4.184, las, cf, tipo, varCf };
  }

  // Curto trifásico no secundário. s kVA, v V, z %, scc MVA a montante (vazio = barra infinita).
  function trafo({ s, v, z, scc }) {
    const inom = s / (Math.sqrt(3) * v), zt = z / 100 + (scc > 0 ? s / 1000 / scc : 0);
    return { inom: inom * 1000, icc: inom / zt };
  }

  // NR-10, Anexo II, Tabela 1: [limite superior em kV (exclusive), Rr, Rc].
  const ZONAS = [[1, .2, .7], [3, .22, 1.22], [6, .25, 1.25], [10, .35, 1.35], [15, .38, 1.38], [20, .4, 1.4], [30, .56, 1.56], [36, .58, 1.58], [45, .63, 1.63], [60, .83, 1.83], [70, .9, 1.9], [110, 1, 2], [132, 1.1, 3.1], [150, 1.2, 3.2], [220, 1.6, 3.6], [275, 1.8, 3.8], [380, 2.5, 4.5], [480, 3.2, 5.2], [700, 5.2, 7.2]];
  function zona(kv) {
    const i = kv > 0 ? ZONAS.findIndex(z => kv < z[0]) : -1;
    return i < 0 ? null : { de: i ? ZONAS[i - 1][0] : 0, ate: ZONAS[i][0], rr: ZONAS[i][1], rc: ZONAS[i][2] };
  }

  // NR-10 (Portaria MTE 737/2026), Anexo IV, Quadro I: [nome, kA, s, mm, categoria].
  const EPI = [
    ['Painel ou equipamento até 240 V', 25, .03, 455, 1],
    ['Painel ou equipamento acima de 240 V até 600 V', 25, .03, 455, 2],
    ['CCM classe 600 V', 65, .03, 455, 2, [42, .33, 4]],
    ['Aparelhagem ou quadro de distribuição classe 600 V', 35, .5, 455, 4],
    ['Outro equipamento classe 600 V (277 a 600 V)', 65, .03, 455, 2],
    ['Partida de motor NEMA E2, 2,3 a 7,2 kV', 35, .24, 910, 4],
    ['Aparelhagem metal-revestida, 1 a 15 kV', 35, .24, 910, 4],
    ['Chave seccionadora em invólucro metálico, 1 a 15 kV', 35, .24, 910, 4],
    ['Outro equipamento de 1 a 15 kV', 35, .24, 910, 4],
    ['Corrente contínua, acima de 150 V até 600 V']
  ];
  const ATPV = [0, 4, 8, 25, 40];
  function epi(n, ka, s, mm) {
    if (!(ka > 0 && s > 0 && mm > 0)) return null;
    if (n === 9) {
      const m = [];
      if (ka >= 10) m.push('a corrente é de 10 kA ou mais'); if (s > 2) m.push('o arco dura mais que 2 s'); if (mm < 455) m.push('a distância é menor que 455 mm');
      return { cat: m.length ? 0 : ka < 3 ? 2 : ka < 7 ? 3 : 4, motivos: m, linha: 'corrente abaixo de 10 kA, arco de até 2 s, 455 mm ou mais' };
    }
    const [, i, t, d, c, alt] = EPI[n], ops = [[i, t, c]]; if (alt) ops.push(alt);
    const ok = ops.find(o => ka <= o[0] && s <= o[1]), m = [], nb = (x, k = 2) => x.toLocaleString('pt-BR', { maximumFractionDigits: k });
    const linha = ops.map(o => `até ${nb(o[0])} kA e ${nb(o[1])} s`).join(', ou ') + `, a ${d} mm ou mais`;
    if (!ok) m.push(alt ? 'a combinação de corrente e tempo passa dos limites da linha' : [ka > i && 'a corrente de falha é maior que a da linha', s > t && 'o tempo de eliminação é maior que o da linha'].filter(Boolean).join(' e '));
    if (mm < d) m.push('a distância de trabalho é menor que a da linha');
    return { cat: m.length ? 0 : ok[2], motivos: m, linha };
  }

  // NR-12, Anexo I, item A, cortina vertical. t em ms, det em mm.
  function cortina(t, det) {
    if (!(t > 0 && det > 0 && det <= 70)) return null;
    const c = det <= 14 ? 0 : det <= 20 ? 80 : det <= 30 ? 130 : det <= 40 ? 240 : 850, T = t / 1000;
    const s2 = 2000 * T + c, s1 = 1600 * T + c;
    if (s2 <= 500) return { s: Math.max(s2, 100), bruto: s2, k: 2000, c };
    return { s: Math.max(s1, 500), bruto: s1, k: 1600, c };
  }
  return { arco, limites, fatorCaixa, trafo, zona, ZONAS, EPI, ATPV, epi, cortina, aberto };
})();
if (typeof module !== 'undefined') module.exports = Motor;
{
const li={pt:0,en:1,es:2}[document.documentElement.lang.slice(0,2)]||0,loc=['pt-BR','en-US','es-ES'][li],dec=li===1?'.':',';
const $=i=>document.getElementById(i),TABS=['arco','curto','epi','zonas','deslig','cortina'];
const T={
t1:['Tempo para a corrente de arco plena (ms)','Time for the full arcing current (ms)','Tiempo para la corriente de arco plena (ms)'],
t2:['Tempo para a corrente de arco reduzida (ms)','Time for the reduced arcing current (ms)','Tiempo para la corriente de arco reducida (ms)'],
t1a:['Tempo para <b>#</b>, arco pleno (ms)','Time for <b>#</b>, full arc (ms)','Tiempo para <b>#</b>, arco pleno (ms)'],
t2a:['Tempo para <b>#</b>, arco reduzido (ms)','Time for <b>#</b>, reduced arc (ms)','Tiempo para <b>#</b>, arco reducido (ms)'],
etempos:['Informe os dois tempos de eliminação, em milissegundos.','Enter both clearing times, in milliseconds.','Indique los dos tiempos de despeje, en milisegundos.'],
ems:['Tempo abaixo de 4 ms. Este campo é em milissegundos: 0,1 s = 100 ms.','Time below 4 ms. This field is in milliseconds: 0.1 s = 100 ms.','Tiempo inferior a 4 ms. Este campo es en milisegundos: 0,1 s = 100 ms.'],
emsc:['Tempo muito curto. Os campos são em milissegundos: 0,18 s = 180 ms.','Time too short. The fields are in milliseconds: 0.18 s = 180 ms.','Tiempo demasiado corto. Los campos son en milisegundos: 0,18 s = 180 ms.'],
aepi:['Consulta orientativa à tabela da norma. A escolha do EPI cabe a profissional habilitado, com os dados reais da instalação. Antes do EPI vem a desenergização.','Indicative lookup of the rule\'s table. PPE must be chosen by a qualified professional, with the real data of the installation. De-energization comes before PPE.','Consulta orientativa de la tabla de la norma. La elección del EPP corresponde a un profesional habilitado, con los datos reales de la instalación. Antes del EPP viene la desenergización.'],
fora:['Sem resultado até corrigir os dados acima.','No result until the data above is corrected.','Sin resultado hasta corregir los datos de arriba.'],
pleno:['Pleno','Full','Pleno'],red:['Reduzido','Reduced','Reducido'],
apleno:['arco pleno','full arc','arco pleno'],ared:['arco reduzido','reduced arc','arco reducido'],
nad:['na distância de trabalho, pior caso','at the working distance, worst case','a la distancia de trabajo, peor caso'],
lim:['limite de aproximação (1,2 cal/cm²)','arc flash boundary (1.2 cal/cm²)','límite de aproximación (1,2 cal/cm²)'],
em:['1,2 cal/cm² a #','1.2 cal/cm² at #','1,2 cal/cm² a #'],
cenario:['Cenário','Scenario','Escenario'],corr:['Corrente (kA)','Current (kA)','Corriente (kA)'],ener:['Energia (cal/cm²)','Energy (cal/cm²)','Energía (cal/cm²)'],limt:['Limite (m)','Boundary (m)','Límite (m)'],
a40:['Acima de 40 cal/cm². Não planeje trabalho energizado nesta condição: desenergize ou reduza o tempo de eliminação.','Above 40 cal/cm². Do not plan energized work in this condition: de-energize or shorten the clearing time.','Por encima de 40 cal/cm². No planifique trabajo energizado en esta condición: desenergice o reduzca el tiempo de despeje.'],
a2s:['Há tempo acima de 2 s. Justifique no estudo a duração do arco adotada.','There is a time above 2 s. Justify the arc duration adopted in the study.','Hay un tiempo superior a 2 s. Justifique en el estudio la duración del arco adoptada.'],
adim:['Dimensão acima de 1.244,6 mm: o método limita a correção de invólucro a esse valor.','Dimension above 1,244.6 mm: the method caps the enclosure correction at that value.','Dimensión superior a 1.244,6 mm: el método limita la corrección de la envolvente a ese valor.'],
orient:['<b>Resultado orientativo.</b> Não use para escolher EPI, emitir etiqueta nem liberar trabalho. Para isso é preciso o estudo de energia incidente, feito por profissional habilitado e com ART.','<b>Indicative result.</b> Do not use it to choose PPE, issue labels or release work. That requires an incident energy study by a qualified professional.','<b>Resultado orientativo.</b> No lo use para elegir EPP, emitir etiquetas ni autorizar trabajos. Para eso hace falta el estudio de energía incidente, hecho por un profesional habilitado.'],
copiar:['Copiar memória de cálculo','Copy calculation record','Copiar memoria de cálculo'],copiado:['Copiado','Copied','Copiado'],ncopiou:['Não foi possível copiar','Could not copy','No se pudo copiar'],
pedir:['Pedir o estudo','Request the study (plants in Brazil)','Pedir el estudio (plantas en Brasil)'],norma:['Entender a nova NR-10','About the new NR-10','Entender la nueva NR-10'],
wa:['Olá! Usei a calculadora de arco elétrico do site e quero falar sobre um estudo de energia incidente. [NR10]','Hello! I used the arc flash calculator on your website and would like to talk about an incident energy study. [NR10]','¡Hola! Usé la calculadora de arco eléctrico del sitio y quiero hablar sobre un estudio de energía incidente. [NR10]'],
rot:['Painel, trabalhador a # mm e limite de aproximação a ## m','Panel, worker at # mm and arc flash boundary at ## m','Tablero, trabajador a # mm y límite de aproximación a ## m'],
m0:['ENERGIA INCIDENTE DE ARCO ELÉTRICO (pré-análise, sem valor de laudo)','ARC FLASH INCIDENT ENERGY (pre-analysis, not a technical report)','ENERGÍA INCIDENTE DE ARCO ELÉCTRICO (preanálisis, sin valor de informe técnico)'],
m1:['Método: IEEE 1584-2018','Method: IEEE 1584-2018','Método: IEEE 1584-2018'],
m2:['Eletrodos','Electrodes','Electrodos'],m3:['Tensão','Voltage','Tensión'],m4:['Curto franco','Bolted fault','Cortocircuito franco'],m5:['Distância entre eletrodos','Electrode gap','Distancia entre electrodos'],m6:['Distância de trabalho','Working distance','Distancia de trabajo'],m7:['Invólucro','Enclosure','Envolvente'],m8:['limite','boundary','límite'],
m9:['Ferramentas técnicas EACARD, versão 1.0. Não substitui estudo com ART.','EACARD technical tools, version 1.0. Does not replace a study by a qualified professional.','Herramientas técnicas EACARD, versión 1.0. No sustituye el estudio de un profesional habilitado.'],
pos:['Preencha os campos com números maiores que zero.','Fill in the fields with numbers greater than zero.','Complete los campos con números mayores que cero.'],
icc:['curto-circuito trifásico','three-phase short circuit','cortocircuito trifásico'],inom:['corrente nominal','rated current','corriente nominal'],usar:['Usar no cálculo de arco','Use in the arc flash calculation','Usar en el cálculo de arco'],
cat:['Categoria','Category','Categoría'],vest:['Vestimenta com proteção mínima de <b># cal/cm²</b> (ATPV ou EBT) e os demais itens do quadro de EPI do Anexo IV.','Clothing with minimum protection of <b># cal/cm²</b> (ATPV or EBT) and the other items in the Annex IV PPE table.','Vestimenta con protección mínima de <b># cal/cm²</b> (ATPV o EBT) y los demás ítems del cuadro de EPP del Anexo IV.'],
cc:['Os valores de corrente contínua foram estimados ao ar livre. Dentro de um invólucro, a norma recomenda considerar proteção adicional. Roupa que possa ter contato com eletrólito de bateria também precisa ser avaliada para isso.','The direct current values were estimated in open air. Inside an enclosure, the rule recommends considering additional protection. Clothing that may be exposed to battery electrolyte must also be evaluated for that.','Los valores de corriente continua se estimaron al aire libre. Dentro de una envolvente, la norma recomienda considerar protección adicional. La ropa que pueda estar expuesta a electrolito de batería también debe evaluarse para eso.'],
linha:['Limites desta linha','Limits of this row','Límites de esta fila'],estudo:['Estudo obrigatório','Study required','Estudio obligatorio'],
porque:['O Anexo IV não pode ser aplicado porque','Annex IV cannot be applied because','El Anexo IV no se puede aplicar porque'],e:[' e ',' and ',' y '],ver:['Ver a pré-análise de arco','See the arc flash pre-analysis','Ver el preanálisis de arco'],
l1:['até # kA e ## s','up to # kA and ## s','hasta # kA y ## s'],ou:[', ou ',', or ',', o '],l2:[', a # mm ou mais',', at # mm or more',', a # mm o más'],lcc:['corrente abaixo de 10 kA, arco de até 2 s, 455 mm ou mais','current below 10 kA, arc of up to 2 s, 455 mm or more','corriente inferior a 10 kA, arco de hasta 2 s, 455 mm o más'],
menos1:['menos de 1','below 1','menos de 1'],amenos:['# a menos de ##','# to below ##','# a menos de ##'],rr:['raio da zona de risco','risk zone radius','radio de la zona de riesgo'],rc:['raio da zona controlada','controlled zone radius','radio de la zona controlada'],
crc:['controlada: #','controlled: #','controlada: #'],crr:['risco: #','risk: #','riesgo: #'],rotz:['Zona de risco até # m e zona controlada até ## m','Risk zone up to # m and controlled zone up to ## m','Zona de riesgo hasta # m y zona controlada hasta ## m'],
livre:['Depois de # começa a zona livre.','The free zone starts beyond #.','Después de # empieza la zona libre.'],ekv:['Informe a tensão em kV, abaixo de 700 kV.','Enter the voltage in kV, below 700 kV.','Indique la tensión en kV, inferior a 700 kV.'],
ecort:['Preencha os três tempos e a capacidade de detecção, de até 70 mm.','Fill in the three times and the detection capability, up to 70 mm.','Complete los tres tiempos y la capacidad de detección, de hasta 70 mm.'],
dmin:['distância mínima da zona de perigo até a cortina','minimum distance from the danger zone to the curtain','distancia mínima de la zona de peligro a la cortina'],apl:['. Aplicado o mínimo de # mm.','. The minimum of # mm was applied.','. Se aplicó el mínimo de # mm.'],
nr12:['Confira na máquina o tempo de parada e os acessos laterais, por cima e por baixo. A adequação à NR-12 depende da apreciação de risco completa.','Check on the machine the stopping time and access from the sides, above and below. NR-12 compliance depends on the complete risk assessment.','Verifique en la máquina el tiempo de parada y los accesos laterales, por arriba y por abajo. La adecuación a la NR-12 depende de la evaluación de riesgos completa.']
};
// Mensagens e nomes que o motor devolve em português
const D={
'Preencha todos os campos com números maiores que zero.':['Fill in all fields with numbers greater than zero.','Complete todos los campos con números mayores que cero.'],
'Informe as dimensões do invólucro.':['Enter the enclosure dimensions.','Indique las dimensiones de la envolvente.'],
'Tensão fora da faixa do método: 208 V a 15 kV.':['Voltage outside the range of the method: 208 V to 15 kV.','Tensión fuera del rango del método: 208 V a 15 kV.'],
'Curto-circuito fora da faixa: 0,5 a 106 kA até 600 V.':['Fault current outside the range: 0.5 to 106 kA up to 600 V.','Cortocircuito fuera del rango: 0,5 a 106 kA hasta 600 V.'],
'Curto-circuito fora da faixa: 0,2 a 65 kA acima de 600 V.':['Fault current outside the range: 0.2 to 65 kA above 600 V.','Cortocircuito fuera del rango: 0,2 a 65 kA por encima de 600 V.'],
'Distância entre eletrodos fora da faixa: 6,35 a 76,2 mm até 600 V.':['Electrode gap outside the range: 6.35 to 76.2 mm up to 600 V.','Distancia entre electrodos fuera del rango: 6,35 a 76,2 mm hasta 600 V.'],
'Distância entre eletrodos fora da faixa: 19,05 a 254 mm acima de 600 V.':['Electrode gap outside the range: 19.05 to 254 mm above 600 V.','Distancia entre electrodos fuera del rango: 19,05 a 254 mm por encima de 600 V.'],
'Distância de trabalho abaixo do mínimo do método: 305 mm.':['Working distance below the minimum of the method: 305 mm.','Distancia de trabajo inferior al mínimo del método: 305 mm.'],
'A largura do invólucro precisa ter ao menos 4 vezes a distância entre eletrodos.':['The enclosure width must be at least 4 times the electrode gap.','El ancho de la envolvente debe ser al menos 4 veces la distancia entre electrodos.'],
'Painel ou equipamento até 240 V':['Panel or equipment up to 240 V','Tablero o equipo hasta 240 V'],
'Painel ou equipamento acima de 240 V até 600 V':['Panel or equipment above 240 V up to 600 V','Tablero o equipo de más de 240 V hasta 600 V'],
'CCM classe 600 V':['MCC, 600 V class','CCM clase 600 V'],
'Aparelhagem ou quadro de distribuição classe 600 V':['Switchgear or switchboard, 600 V class','Aparamenta o tablero de distribución clase 600 V'],
'Outro equipamento classe 600 V (277 a 600 V)':['Other 600 V class equipment (277 to 600 V)','Otro equipo clase 600 V (277 a 600 V)'],
'Partida de motor NEMA E2, 2,3 a 7,2 kV':['NEMA E2 motor starter, 2.3 to 7.2 kV','Arrancador de motor NEMA E2, 2,3 a 7,2 kV'],
'Aparelhagem metal-revestida, 1 a 15 kV':['Metal-clad switchgear, 1 to 15 kV','Aparamenta con revestimiento metálico, 1 a 15 kV'],
'Chave seccionadora em invólucro metálico, 1 a 15 kV':['Metal-enclosed disconnect switch, 1 to 15 kV','Seccionador en envolvente metálica, 1 a 15 kV'],
'Outro equipamento de 1 a 15 kV':['Other equipment, 1 to 15 kV','Otro equipo de 1 a 15 kV'],
'Corrente contínua, acima de 150 V até 600 V':['Direct current, above 150 V up to 600 V','Corriente continua, más de 150 V hasta 600 V'],
'a corrente é de 10 kA ou mais':['the current is 10 kA or more','la corriente es de 10 kA o más'],
'o arco dura mais que 2 s':['the arc lasts more than 2 s','el arco dura más de 2 s'],
'a distância é menor que 455 mm':['the distance is less than 455 mm','la distancia es menor que 455 mm'],
'a combinação de corrente e tempo passa dos limites da linha':['the combination of current and time exceeds the limits of the row','la combinación de corriente y tiempo supera los límites de la fila'],
'a corrente de falha é maior que a da linha':['the fault current is higher than that of the row','la corriente de falla es mayor que la de la fila'],
'o tempo de eliminação é maior que o da linha':['the clearing time is longer than that of the row','el tiempo de despeje es mayor que el de la fila'],
'a distância de trabalho é menor que a da linha':['the working distance is shorter than that of the row','la distancia de trabajo es menor que la de la fila'],
'Painel ou CCM de baixa tensão':['Low-voltage panel or MCC','Tablero o CCM de baja tensión'],
'Painel ou CCM de baixa tensão, raso (até 203 mm)':['Low-voltage panel or MCC, shallow (up to 203 mm)','Tablero o CCM de baja tensión, poco profundo (hasta 203 mm)'],
'Quadro geral de baixa tensão':['Main low-voltage switchgear','Tablero general de baja tensión'],
'Caixa de ligação de cabos, baixa tensão':['Cable junction box, low voltage','Caja de conexión de cables, baja tensión'],
'Cubículo classe 5 kV':['Switchgear cubicle, 5 kV class','Celda clase 5 kV'],'CCM classe 5 kV':['MCC, 5 kV class','CCM clase 5 kV'],
'Cubículo classe 15 kV':['Switchgear cubicle, 15 kV class','Celda clase 15 kV'],'CCM classe 15 kV':['MCC, 15 kV class','CCM clase 15 kV'],
'típico':['typical','típica'],'raso':['shallow','poco profunda']};
const t=(k,a,b)=>T[k][li].replace('##',b).replace('#',a),d=s=>li?D[s][li-1]:s;
// Em português e espanhol "13.800" é milhar e "26,2" é decimal; em inglês "13,800" é milhar e "26.2" é decimal. Texto inválido vira NaN e bloqueia o cálculo.
const num=i=>{let s=$(i).value.trim().replace(/\s/g,'');if(li===1){if(/^[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/.test(s))s=s.replace(/,/g,'')}else if(/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'');s=s.replace(',','.');return /^\d*\.?\d+$|^\d+\.$/.test(s)?+s:NaN};
const nb=(x,n=0)=>x.toLocaleString(loc,{minimumFractionDigits:n,maximumFractionDigits:n,useGrouping:true}),nx=x=>x.toLocaleString(loc,{maximumFractionDigits:2}),campo=x=>String(x).replace('.',dec);
const up=(x,n)=>Math.ceil(x*10**n-1e-9)/10**n; // arredonda para cima: em segurança, 1,201 não pode aparecer como 1,20
const EQ=[['Painel ou CCM de baixa tensão',25,355.6,304.8,250,457.2],['Painel ou CCM de baixa tensão, raso (até 203 mm)',25,355.6,304.8,200,457.2],['Quadro geral de baixa tensão',32,508,508,508,609.6],['Caixa de ligação de cabos, baixa tensão',13,355.6,304.8,250,457.2],['Cubículo classe 5 kV',104,914.4,914.4,914.4,914.4],['CCM classe 5 kV',104,660.4,660.4,660.4,914.4],['Cubículo classe 15 kV',152,1143,762,762,914.4],['CCM classe 15 kV',152,914.4,914.4,914.4,914.4]];
document.querySelectorAll('.ft input').forEach(e=>e.value=e.value.replace(',',dec));
$('a-eq').innerHTML=EQ.map((e,i)=>`<option value="${i}">${d(e[0])}</option>`).join('');
$('e-eq').innerHTML=Motor.EPI.map((e,i)=>`<option value="${i}">${d(e[0])}</option>`).join('');$('e-eq').value='2';
$('e-c').innerHTML=[1,2,3,4].map(c=>`<tr><td>${c}</td><td>${Motor.ATPV[c]} cal/cm²</td></tr>`).join('');
const preset=()=>{const e=EQ[$('a-eq').value];['a-g','a-h','a-w','a-p','a-d'].forEach((k,j)=>$(k).value=campo(e[j+1]));$('a-v').value=e[1]===104?'4160':e[1]===152?'13800':'440'};preset();
function cena(marcas,max,rot){ // desenho em escala: painel à esquerda, distâncias em mm para a direita
  const W=560,x0=74,x=m=>x0+m/max*(W-x0-22);
  return `<svg viewBox="0 0 ${W} 232" role="img" aria-label="${rot}">`+
  marcas.filter(m=>m.z).map(m=>`<rect x="${x0}" y="22" width="${x(m.m)-x0}" height="170" fill="var(${m.z})"/>`).join('')+
  `<path d="M0 192H${W}" stroke="var(--ink)" stroke-width="2"/><rect x="14" y="40" width="60" height="152" fill="#3a3b40" stroke="var(--ink)"/><path d="M22 48h44v136H22zM58 108v18" fill="none" stroke="var(--ink)"/><path d="M42 74 34 94h9l-4 16 14-22h-9l5-14z" fill="var(--rosa)"/>`+
  marcas.map(m=>{const X=x(m.m),fim=X>W-150;return m.p?`<g fill="var(--ink)"><circle cx="${X+9}" cy="88" r="10"/><path d="M${X} 102h18q5 0 5 6v36h-5v48h-8v-44h-2v44h-8v-48h-5v-36q0-6 5-6z"/></g><path d="M${x0} 206H${X}m0-5v10M${x0} 201v10" stroke="var(--ink)" fill="none"/><text x="${Math.max(x0,X-40)}" y="227">${m.r}</text>`:`<path d="M${X} 22V192" stroke="var(--rosa)" stroke-width="2" stroke-dasharray="6 4"/><text x="${X+(fim?-6:6)}" y="${m.y||16}" text-anchor="${fim?'end':'start'}">${m.r}</text>`}).join('')+'</svg>';
}
const fora=e=>`<div class="er">${e.map(x=>`<p>${x}</p>`).join('')}</div><p>${t('fora')}</p>`;
const NR=['/nova-nr-10/','/en/new-nr-10/','/es/nueva-nr-10/'][li];
let memo='';
function arco(){
  const ec=$('a-ec').value,ab=Motor.aberto(ec);$('a-cx').style.display=ab?'none':'';
  const p={ec,v:num('a-v')/1000,ibf:num('a-i'),g:num('a-g'),d:num('a-d'),h:num('a-h'),w:num('a-w'),dep:num('a-p')},t1=num('a-t1'),t2=num('a-t2');
  const a=Motor.arco({...p,t:t1}),b=Motor.arco({...p,t:t2},true),R=$('a-r');memo='';
  $('a-l1').innerHTML=a.erros.length?t('t1'):t('t1a',nb(a.iarc,2)+' kA');$('a-l2').innerHTML=a.erros.length?t('t2'):t('t2a',nb(b.iarc,2)+' kA');
  const er=a.erros.map(d);if(!(t1>0&&t2>0))er.push(t('etempos'));else if(Math.min(t1,t2)<4)er.push(t('ems'));
  if(er.length)return R.innerHTML=fora(er);
  const m=a.cal>=b.cal?a:b,E=up(m.cal,2),L=up(Math.max(a.las,b.las)/1000,2),av=[];
  if(E>40)av.push(t('a40'));if(Math.max(t1,t2)>2000)av.push(t('a2s'));if(!ab&&(p.h>1244.6||p.w>1244.6))av.push(t('adim'));
  const maxi=Math.max(L*1000,p.d)*1.12;
  R.innerHTML=`<div class="two"><div><div class="n">${nb(E,2)} <span>cal/cm²</span></div><div>${t('nad')} (${t(m===a?'apleno':'ared')})</div></div><div><div class="n">${nb(L,2)} <span>m</span></div><div>${t('lim')}</div></div></div>`+
  cena([{m:L*1000,z:'--zone',r:t('em',nb(L,2)+' m')},{m:p.d,p:1,r:`${nb(p.d)} mm`}],maxi,t('rot',nb(p.d),nb(L,2)))+
  `<table><thead><tr><th>${t('cenario')}</th><th>${t('corr')}</th><th>${t('ener')}</th><th>${t('limt')}</th></tr></thead><tbody>${[['pleno',a],['red',b]].map(([n,r])=>`<tr${r===m?' class="on"':''}><td>${t(n)}</td><td>${nb(r.iarc,2)}</td><td>${nb(up(r.cal,2),2)}</td><td>${nb(up(r.las/1000,2),2)}</td></tr>`).join('')}</tbody></table>`+
  av.map(x=>`<p class="er">${x}</p>`).join('')+
  `<div class="av"><p>${t('orient')}</p></div><div class="bt"><a class="btn p" href="https://wa.me/5511928245129?text=${encodeURIComponent(t('wa'))}" target="_blank" rel="noopener">${t('pedir')}</a><button class="btn s" type="button" id="a-cp">${t('copiar')}</button><a class="btn s" href="${NR}">${t('norma')}</a></div>`;
  const res=(n,r,x)=>`${t(n)}: ${nb(r.iarc,2)} kA, ${nb(x,1)} ms, ${nb(up(r.cal,2),2)} cal/cm², ${t('m8')} ${nb(up(r.las/1000,2),2)} m`;
  memo=[t('m0'),t('m1'),`${t('m2')}: ${ec} | ${t('m3')}: ${nb(p.v*1000)} V | ${t('m4')}: ${nb(p.ibf,2)} kA`,`${t('m5')}: ${nb(p.g,1)} mm | ${t('m6')}: ${nb(p.d,1)} mm${ab?'':` | ${t('m7')}: ${nb(p.h,1)} x ${nb(p.w,1)} x ${nb(p.dep,1)} mm (${d(a.tipo)}, CF ${nb(a.cf,3)})`}`,res('pleno',a,t1),res('red',b,t2),t('m9')].join('\n');
}
function curto(){const o={s:num('c-s'),v:num('c-v'),z:num('c-z')},vazio=!$('c-m').value.trim();o.scc=vazio?0:num('c-m');const R=$('c-r');
  if(!(o.s>0&&o.v>0&&o.z>0)||(!vazio&&!(o.scc>0)))return R.innerHTML=fora([t('pos')]);
  const r=Motor.trafo(o);R.innerHTML=`<div class="two"><div><div class="n">${nb(r.icc,2)} <span>kA</span></div><div>${t('icc')}</div></div><div><div class="n">${nb(r.inom)} <span>A</span></div><div>${t('inom')}</div></div></div><div class="bt"><button class="btn p" type="button" id="c-go">${t('usar')}</button></div>`;
  $('c-go').onclick=()=>{$('a-i').value=campo(r.icc.toFixed(2));$('a-v').value=$('c-v').value;arco();location.hash='arco'}}
function epi(){const n=+$('e-eq').value,r=Motor.epi(n,num('e-i'),num('e-t'),num('e-d')),R=$('e-r'),e=Motor.EPI[n];if(!r)return R.innerHTML=fora([t('pos')]);
  const linha=n===9?t('lcc'):[[e[1],e[2]],...(e[5]?[e[5]]:[])].map(o=>t('l1',nx(o[0]),nx(o[1]))).join(t('ou'))+t('l2',e[3]);
  R.innerHTML=(r.cat?`<div class="n">${t('cat')} ${r.cat}</div><p>${t('vest',Motor.ATPV[r.cat])}</p>${n===9?`<p>${t('cc')}</p>`:''}`:`<div class="n n2">${t('estudo')}</div><p>${t('porque')} ${r.motivos.flatMap(x=>x.split(' e o tempo ').map((y,i)=>i?'o tempo '+y:y)).map(d).join(t('e'))}.</p>`)+`<p class="s">${t('linha')}: ${linha}.</p><div class="av"><p>${t('aepi')}</p></div>`+(r.cat?'':`<div class="bt"><a class="btn p" href="#arco">${t('ver')}</a><a class="btn s" href="${NR}">${t('norma')}</a></div>`)}
function zonas(){const z=Motor.zona(num('z-v')),m=x=>nb(x,2)+' m';
  $('z-t').innerHTML=Motor.ZONAS.map((l,i)=>`<tr${z&&l[0]===z.ate?' class="on"':''}><td>${i?t('amenos',nb(Motor.ZONAS[i-1][0]),nb(l[0])):t('menos1')}</td><td>${nb(l[1],2)}</td><td>${nb(l[2],2)}</td></tr>`).join('');
  $('z-r').innerHTML=z?`<div class="two"><div><div class="n">${nb(z.rr,2)} <span>m</span></div><div>${t('rr')}</div></div><div><div class="n">${nb(z.rc,2)} <span>m</span></div><div>${t('rc')}</div></div></div>`+cena([{m:z.rc*1000,z:'--zone2',r:t('crc',m(z.rc))},{m:z.rr*1000,z:'--zone',r:t('crr',m(z.rr)),y:z.rr/z.rc>.35?212:16}],z.rc*1150,t('rotz',nb(z.rr,2),nb(z.rc,2)))+`<p class="s">${t('livre',m(z.rc))}</p>`:fora([t('ekv')])}
function cortina(){const x=['n-a','n-b','n-c'].map(num),c=num('n-d'),R=$('n-r'),S=x[0]+x[1]+x[2],r=x.every(y=>y>=0)&&c>0&&x[2]>0?Motor.cortina(S,c):null;if(!r)return R.innerHTML=fora([t('ecort')]);if(x[2]<10||x[0]>0&&x[0]<1||x[1]>0&&x[1]<1)return R.innerHTML=fora([t('emsc')]);
  R.innerHTML=`<div class="n">${nb(Math.ceil(r.s-1e-9))} <span>mm</span></div><p>${t('dmin')}</p><p>S = ${nb(r.k)} × ${nb(S/1000,3)} + ${r.c} = ${nb(Math.ceil(r.bruto-1e-9))} mm${r.s>r.bruto?t('apl',nb(r.s)):''}</p><div class="av"><p>${t('nr12')}</p></div>`}
const tudo=()=>{arco();curto();epi();zonas();cortina()};
const aba=()=>{const h=TABS.includes(location.hash.slice(1))?location.hash.slice(1):'arco';TABS.forEach(i=>$('s-'+i).hidden=i!==h);document.querySelectorAll('.ftn a').forEach(a=>a.hash==='#'+h?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'))};
$('a-eq').addEventListener('change',preset);
const F=document.querySelector('.ft');F.addEventListener('input',tudo);F.addEventListener('change',tudo);F.addEventListener('submit',e=>e.preventDefault());
F.addEventListener('click',async e=>{if(e.target.id!=='a-cp')return;try{await navigator.clipboard.writeText(memo);e.target.textContent=t('copiado')}catch{e.target.textContent=t('ncopiou')}});
addEventListener('hashchange',()=>{aba();const n=document.querySelector('.ftn');scrollTo(0,n.offsetTop-72)});
tudo();aba();
}
