/* =========================================================
   slidesData.js — dados do seminário.
   • CONFIG: todos os números dos exemplos (edite aqui; o engine recalcula).
   • MODULES / SCREENS: uma animação por tela; texto mínimo.
   • "notes" só aparecem na janela do apresentador (tecla N).
   ========================================================= */

const CONFIG = {
  // Viga de referência (fio condutor dos 6 módulos)
  ref: {
    L: 4,            // m
    P: 10,           // kN (pontual no meio)  → q = P/L = 2,5 kN/m
    E: 200000,       // MPa (aço)
    fy: 250,         // MPa
    fsAdm: 1.5,      // σadm = fy / 1,5 (critério didático)
    flechaLim: 360,  // δ ≤ L/360
    perfil:  { d: 160, bf: 100, tf: 5, tw: 4 },  // perfil I hipotético (troque pelo de catálogo)
    folgado: { d: 200, bf: 100, tf: 6, tw: 5 }
  },
  // Maquete (régua de acrílico). Troque "medido" pelas leituras reais (mm); null = usa o previsto.
  maquete: { L: 300, b: 25, h: 3, E: 3000, massas: [200, 400, 600], medido: [null, null, null] },
  // Ensaio de 4 pontos (valores ilustrativos — trocar pelos dados do laboratório)
  concreto: { b: 150, h: 150, L: 450, a: 150, fct: 4.5, Ec: 27000 },
  // Régua (módulo 5, slide 1) — dados do PDF do Integrante 5
  regua: { L: 300, F: 10, E: 2000, b: 30, h: 2 },   // mm, N, MPa
  // Remoção do miolo ocioso (módulo 5, slide 3) — cm
  miolo: { H: 20, b: 10, tf: 2, tw: 1.6 },
  // Mezanino
  mezanino: { L: 5, q: 9, flechaLim: 350, sigAdm: 166 }   // m, kN/m, L/350, MPa
};

const MODULES = [
  { id: 1, nav: "1 Histórico",  who: "Integrante 1", time: "4 min (+ abertura 0:30 e conclusão 1:30)" },
  { id: 2, nav: "2 Apoios",     who: "Integrante 2", time: "5 min" },
  { id: 3, nav: "3 Cargas",     who: "Integrante 3 + Integrante 4", time: "6 min" },
  { id: 4, nav: "4 Tensões",    who: "Integrante 4", time: "7 min" },
  { id: 5, nav: "5 Seções",     who: "Integrante 5", time: "7 min" },
  { id: 6, nav: "6 Diagramas",  who: "Integrante 6 (apoio: 4 e 5)", time: "7 min" }
];

// key = instante (0–1) em que a animação aparece "completa" quando está pausada.
const SCREENS = [
  /* ---------- MÓDULO 1 — Histórico ---------- */
  { id: "s12", mod: 1, title: "Quatro marcos da flexão", line: "Cada um corrigiu o anterior.",
    render: "rTimeline", key: 0.95,
    notes: ["Abertura: apresentar o tema e as 3 perguntas do seminário (resiste? deforma? gasta menos aço?). Não listar os módulos.", "Uma frase por marco, só pelo que corrigiu do anterior.", "Galileu 1638 → Euler-Bernoulli ~1750 → Navier 1826 → Tacoma 1940."] },
  { id: "s13", mod: 1, title: "Galileu errou por um fator 3", line: "Elástico: σ·b·h²/6, não σ·b·h²/2.",
    render: "rGalileu", key: 0.9,
    notes: ["Galileu: tração uniforme, giro na borda (M = σ·b·h²/2).", "Elástico: σ linear, compressão em cima, LN no centroide (σ·b·h²/6).", "(1/2)/(1/6) = 3: superestimava a resistência 3×."] },
  { id: "s14", mod: 1, title: "Tacoma Narrows, 1940", line: "Vento + torção + pouca rigidez.",
    render: "rTacoma", key: 0.9,
    notes: ["Aberta em jul/1940, caiu em 7/nov/1940 (≈ 4 meses). Vento ≈ 65–68 km/h.", "Explicação mais aceita: instabilidade aeroelástica (acoplamento torção-flexão), indo além de uma ressonância simples.", "Se perguntarem: desprendimento de vórtices e flutter são discutidos na literatura; não afirmar causa única. Não foi fadiga.", "Lição de rigidez (E·I e torção) — não é flexão pura."] },

  { id: "s15", mod: 1, title: "Tacoma: viga de alma cheia", line: "Flexível na torção e exposta ao vento.",
    render: "rDeckSolido", key: 0.55,
    notes: ["Tabuleiro de Tacoma: duas vigas I de alma cheia (h = 2,4 m) sob a pista de concreto e aço, com contraventamento inferior simples.", "Alta flexibilidade lateral e baixa rigidez torcional: o vento gerou turbulência aeroelástica e o tabuleiro torceu.", "Seção quase fechada ao vento: o ar não atravessa, contorna e cria vórtices."] },
  { id: "s16", mod: 1, title: "A alternativa: treliça aberta", line: "Mais rigidez torcional e o vento atravessa.",
    render: "rDeckTrelica", key: 0.55,
    notes: ["Design tradicional: treliça de enrijecimento aberta (h = 2 m), cordas superiores e inferiores, diagonais e montantes de aço.", "Alta rigidez torcional e flexional; permeável ao vento, então o ar passa e não cria o mesmo efeito.", "Comparar com o slide anterior: mesma pista, mesma ação do vento, resposta muito diferente."] },

  /* ---------- MÓDULO 2 — Conceito, vigas e apoios ---------- */
  { id: "s21", mod: 2, title: "O que é flexão?", line: "Carga transversal cria momento M e cortante V.",
    render: "rFlexao", key: 0.5,
    notes: ["Definir em 20 s. Pura: só M (V = 0). Simples: M + V, sem esforço normal.", "Números da viga de referência: P = 10 kN, R = 5 kN, Mmáx = 10 kN·m."] },
  { id: "s22", mod: 2, title: "Três tipos de viga", line: "Mesma carga: o balanço tem 4× o momento.",
    render: "rVigas", key: 0.95,
    notes: ["Biapoiada 5 kN·m · balanço 20 kN·m · contínua 5 kN·m no apoio central.", "Contínua: só citar \"hiperestática\" (mais reações que equações)."] },
  { id: "s23", mod: 2, title: "Apoio móvel: 1 reação", line: "Só Ry. Dilata e gira livre.",
    render: "rApoioMovel", key: 0.5,
    notes: ["Rolete: bloqueia só o vertical. Ex.: ponte, dilatação ≈ 18 mm em 50 m (aço, ΔT = 30 °C).", "Dois apoios fixos impediriam a dilatação e criariam tensões."] },
  { id: "s24", mod: 2, title: "Apoio fixo: 2 reações", line: "Rx e Ry. Gira livre (M = 0).",
    render: "rApoioFixo", key: 0.9,
    notes: ["Carga inclinada 30° → Px = 5 kN, Py = 8,66 kN.", "Só o apoio fixo reage na horizontal: Ax = 5,0 kN."] },
  { id: "s25", mod: 2, title: "Engaste: 3 reações", line: "Rx, Ry e momento M.",
    render: "rEngaste", key: 0.5,
    notes: ["Marquise: P = 2 kN na ponta, L = 1,5 m → M = 3,0 kN·m.", "Rx = 0 porque não há carga horizontal.", "Fechar: contar reações (3 equações no plano): = 3 isostática; > 3 hiperestática."] },

  /* ---------- MÓDULO 3 — Cargas e demonstração ---------- */
  { id: "s31", mod: 3, title: "Pontual × distribuída", line: "Mesma carga total, metade do momento.",
    render: "rCargas", key: 0.4,
    notes: ["Mesmas reações (5 kN). M: 10 → 5 kN·m. Flecha: 9,3 → 5,8 mm (62%).", "A distribuída fica mais perto dos apoios (braço menor)."] },
  { id: "s32", mod: 3, title: "Maquete: carga × flecha", line: "Dobrou a carga, dobrou a flecha.",
    render: "rMaquete", key: 0.75,
    notes: ["Demonstração ao vivo: 3 massas, ler δ, comparar com a previsão, retirar a carga (retorno elástico).", "Trocar os valores previstos pelas leituras (CONFIG.maquete.medido)."] },
  { id: "s33", mod: 3, title: "Dentro da viga", line: "Cima comprime, baixo traciona, meio não muda.",
    render: "rFibras", key: 0.5,
    notes: ["Integrante 4 assume aqui. Número: a fibra inferior alonga 0,56 mm a cada metro.", "Linha neutra: ε = 0 e σ = 0. A fórmula fica para o módulo 4."] },

  /* ---------- MÓDULO 4 — Tensões e ensaio ---------- */
  { id: "s41", mod: 4, title: "De onde vem σ = −M·y/I", line: "Quatro passos.",
    render: "rDeducao", key: 0.95,
    notes: ["Uma linha por passo, sem derivar na lousa.", "Seções planas → ε = −y/ρ → Hooke → equilíbrio M = ∫σ·y dA."] },
  { id: "s42", mod: 4, title: "Perfil de tensões", line: "Linear. Zero na linha neutra.",
    render: "rTensoes", key: 0.5,
    notes: ["Viga de referência: M = 10 kN·m, I = 713 cm⁴, y = 80 mm → σ = ±112 MPa."] },
  { id: "s43", mod: 4, title: "Lei de Hooke: σ = E·ε", line: "Mesma deformação, tensões muito diferentes.",
    render: "rHooke", key: 0.5,
    notes: ["Aço: E = 200 GPa, escoa a ε = 1,25‰. Concreto: E ≈ 27 GPa, fissura à tração a ε ≈ 0,17‰.", "Escalas diferentes nos dois gráficos."] },
  { id: "s44", mod: 4, title: "Ensaio de flexão em 4 pontos", line: "Fissura onde o concreto traciona.",
    render: "rEnsaio", key: 0.85,
    notes: ["Entre as cargas: V = 0 e M constante (flexão pura).", "Pruptura ≈ 34 kN → fct,f = 4,5 MPa (ilustrativo; usar dados reais). Norma do ensaio: NBR 12142; projeto: NBR 6118.", "Por isso o aço na face tracionada."] },

  /* ---------- MÓDULO 5 — Seções e otimização ---------- */
  { id: "s51", mod: 5, title: "A altura manda: I = b·h³/12", line: "Régua em pé: 225× mais rígida.",
    render: "rRuler", key: 0.5,
    notes: ["Dados: L = 300 mm, F = 10 N, E = 2000 MPa; seção 30 × 2 mm.", "Deitada: I = 30·2³/12 = 20 mm⁴ → δ = 140,6 mm (alta deformação).", "Em pé: I = 2·30³/12 = 4 500 mm⁴ (225× maior) → δ = 0,62 mm (quase imperceptível).", "225 = (h/b)² = 15². Mesma massa, mesmo material: só mudou a orientação."] },
  { id: "s52", mod: 5, title: "Efeito de dobrar b e h", line: "A altura tem impacto cúbico.",
    render: "rAltura", key: 0.5,
    notes: ["Dobrar só b: I × 2. Dobrar só h: (2h)³ = 8·h³ → I × 8.", "Corrigir o que estava errado antes: NÃO é × 4."] },
  { id: "s53", mod: 5, title: "Remoção do miolo ocioso", line: "Mesma altura H = 20 cm.",
    render: "rMiolo", key: 0.97,
    notes: ["Maciça 10×20: A = 200 cm², I = 6 667 cm⁴, W = 667 cm³.", "Perfil I (mesas 10×2, alma 1,6): A = 65,6 cm² (−67%); I = 6 667 − 2 867 = 3 800 cm⁴ (−43%); W = 380 cm³.", "W/A: 5,79 cm contra 3,34 cm → ganho de +74% em eficiência.", "Fala-chave: o perfil I sacrifica pouca inércia (zona de baixa tensão) para cortar dois terços do peso e do custo de material.", "Dizer uma vez: W do perfil laminado ≠ W = I/c (módulo de resistência)."] },
  { id: "s54", mod: 5, title: "Mezanino: a flecha manda", line: "Viga biapoiada, carga distribuída (NBR 8800).",
    render: "rMezanino", key: 0.97,
    notes: ["Dados: L = 5 m, q = 9 kN/m → M = q·L²/8 = 28,1 kN·m.", "Resistência: Wx ≥ 2 810 / 16,6 = 169 cm³ (perfil menor).", "Deformação: flecha máx. L/350 = 1,43 cm → I ≥ 5·q·L³·350/(384·E) = 2 563 cm⁴ (perfil maior).", "A flecha manda: exige perfil maior para não ceder além do limite."] },

  /* ---------- MÓDULO 6 — Diagramas e síntese ---------- */
  { id: "s61", mod: 6, title: "Carga pontual: cálculo", line: "Reações → V → M. Passo a passo.",
    render: "rCalcP", key: 0.97,
    notes: ["Primeiro as reações: ΣFx = 0 → Ax = 0; ΣMA = 0 → By = 5 kN; ΣFy = 0 → Ay = 5 kN.", "Depois cortamos a viga em x: de 0 a 2 m, V = Ay = +5 e M = 5x. Passando a carga, V = 5 − 10 = −5.", "M(2) = 10 kN·m. Conferência: M(4) = 0.", "Dica: a distância 2 m é o braço da carga em relação ao apoio A."] },
  { id: "s62", mod: 6, title: "Diagramas V e M: pontual", line: "A área do V constrói o M.",
    render: "rDiagP", key: 0.85,
    notes: ["V constante entre apoio e carga (q = 0) → retângulo. Área = 5·2 = 10 = M(2).", "No meio, V salta 10 kN (o valor da carga). Depois outro retângulo, área −10.", "M: retas (V constante → inclinação constante). Pico onde V = 0 ou muda de sinal."] },
  { id: "s63", mod: 6, title: "Carga distribuída: cálculo", line: "A carga vira uma resultante Q.",
    render: "rCalcQ", key: 0.97,
    notes: ["Para as reações, a carga distribuída vira Q = q·L = 10 kN no centro (x = 2 m).", "V(x) = Ay − q·x: reta com inclinação −q. Zero em x = 2 m.", "M(x) = 5x − 1,25x²: parábola. M(2) = 5 kN·m = q·L²/8."] },
  { id: "s64", mod: 6, title: "Diagramas V e M: distribuída", line: "V reta (2 triângulos), M parábola.",
    render: "rDiagQ", key: 0.85,
    notes: ["V é reta porque a carga é constante (dV/dx = −q). Cruza zero no meio: dois triângulos.", "Cada triângulo: ½·2·5 = 5 kN·m. Somando as áreas: +5 − 5 = 0, por isso M volta a zero.", "M é parábola (grau 2): inclinação de M = V, que varia linearmente."] },
  { id: "s65", mod: 6, title: "Ponte rolante: carga móvel", line: "Cortante nos apoios, momento máximo no meio.",
    photo: "imagens/Perfis%20laminados%20padronizados%20vs.%20soldados%20sob%20medida.webp",
    notes: ["Viga de aço (perfil I) de ponte rolante: a carga P se move, então se analisa a envoltória de momentos (pior caso).", "Mmáx = P·L/4 no meio do vão; cortante máximo nos apoios.", "Abas (mesas) resistem ao momento fletor; alma resiste ao cisalhamento.", "Perfil laminado padronizado × soldado sob medida: o soldado permite ajustar a seção ao esforço."] },
  { id: "s66", mod: 6, title: "Viga de concreto armado", line: "Concreto comprime em cima, aço traciona embaixo.",
    photo: "imagens/Vigas%20de%20concreto%20armado%20em%20edif%C3%ADcios.webp",
    notes: ["Flexão simples em viga de edifício: linha neutra perto do topo, concreto resiste à compressão.", "O concreto fissura na face tracionada; a armadura de aço absorve a tração.", "Liga com o ensaio de 4 pontos do módulo 4."] },
  { id: "s68", mod: 6, title: "Conclusão", line: "Uma ideia de cada integrante.",
    render: "rConclusao", key: 0.97,
    notes: ["Cada integrante diz a própria frase (~10 s), na ordem. Integrante 1 fecha:", "\"Uma viga bem projetada é segura (Civil) e leve (Produção). Estamos abertos às perguntas.\""] }
];

window.CONFIG = CONFIG; window.MODULES = MODULES; window.SCREENS = SCREENS;