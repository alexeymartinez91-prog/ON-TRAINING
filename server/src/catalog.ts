/*
 * Catálogo de ejercicios ON TRAINING.
 * Se genera programáticamente combinando ejercicio base × equipamiento ×
 * agarre/posición (cuando aplica) × unilateral/alternado (cuando aplica) ×
 * ejecución (pausa/tempo o intervalos). Objetivo: 600 ejercicios por grupo
 * muscular, con nombre claro en español, nivel e indicación técnica breve.
 * La selección es round-robin por ejercicio base para que los 600 cubran
 * todos los bases y equipamientos antes de agotar variantes de ejecución.
 */

export type CatalogExercise = {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  level: string;
  defaultSets: string;
  defaultReps: string;
  restSeconds: number;
  instructions: string;
};

const EQUIPMENT: Record<string, [string, string]> = {
  B: ["Barra", "con barra"],
  Z: ["Barra Z", "con barra Z"],
  M: ["Mancuernas", "con mancuernas"],
  Q: ["Máquina", "en máquina"],
  P: ["Polea", "en polea"],
  C: ["Peso corporal", "con peso corporal"],
  E: ["Banda elástica", "con banda elástica"],
  K: ["Kettlebell", "con kettlebell"],
  S: ["Multipower", "en multipower"],
  D: ["Disco", "con disco"],
  T: ["TRX", "en TRX"],
  L: ["Balón medicinal", "con balón medicinal"],
  R: ["Cuerda", "con cuerda"],
  X: ["Cajón", "con cajón"],
  N: ["Trineo", "con trineo"],
  I: ["Cinta de correr", "en cinta"],
  Y: ["Bicicleta", "en bicicleta"],
  G: ["Ergómetro de remo", "en ergómetro"],
  J: ["Elíptica", "en elíptica"],
  U: ["Escaladora", "en escaladora"],
  H: ["Arnés de cuello", "con arnés"],
  W: ["Rueda abdominal", "con rueda abdominal"],
};

type BaseOpts = {
  u?: boolean; // admite unilateral / alternado
  alt?: boolean; // admite alternado (por defecto, si u)
  a?: boolean; // admite el eje de agarre/posición del grupo
  l?: 1 | 2 | 3; // nivel base
  cue?: string;
  reps?: string;
  noExec?: boolean; // isométricos, saltos, paseos: sin pausa/tempo
};
type Base = [string, string, BaseOpts?];

type GroupDef = {
  name: string;
  cue: string;
  sets: string;
  reps: string;
  rest: number;
  axis?: string[]; // agarre o posición, solo bases con a:true
  executions?: string[];
  bases: Base[];
};

const TEMPO = ["", "pausa de 1 s", "tempo 3-1-1", "pausa de 2 s", "tempo 4-1-2", "contracción de 2 s", "pausa de 3 s", "tempo 5-1-1"];

const GROUPS: GroupDef[] = [
  {
    name: "Pecho",
    cue: "Retrae las escápulas, baja con control hasta un estiramiento cómodo y empuja sin rebotar ni despegar la espalda del banco.",
    sets: "3", reps: "8-12", rest: 90,
    axis: ["", "agarre cerrado", "agarre amplio"],
    bases: [
      ["Press de banca", "BMSQPE", { a: true, l: 2 }],
      ["Press inclinado", "BMSQP", { a: true }],
      ["Press declinado", "BMSQ", { a: true }],
      ["Press en el suelo", "BMKE", { a: true }],
      ["Aperturas", "MPQE", { u: true }],
      ["Aperturas inclinadas", "MPE", { u: true }],
      ["Aperturas declinadas", "MPE", { u: true }],
      ["Cruce de poleas altas", "PE", {}],
      ["Cruce de poleas bajas", "PE", {}],
      ["Cruce de poleas a media altura", "PE", {}],
      ["Fondos en paralelas", "CEQ", { l: 3, cue: "Inclina ligeramente el torso, baja hasta notar el estiramiento del pecho y empuja sin encoger los hombros." }],
      ["Flexiones", "CE", { l: 1 }],
      ["Flexiones inclinadas", "C", { l: 1 }],
      ["Flexiones declinadas", "C", { l: 2 }],
      ["Flexiones diamante", "C", { l: 2 }],
      ["Flexiones arquero", "C", { u: true, l: 3 }],
      ["Press de pecho convergente", "Q", { l: 1 }],
      ["Pullover", "MPEB", { cue: "Mantén los codos casi fijos y mueve el peso en arco desde detrás de la cabeza hasta sobre el pecho." }],
      ["Press hex", "M", {}],
      ["Press Svend", "DM", { cue: "Aprieta el disco o las mancuernas entre las palmas durante todo el recorrido." }],
      ["Press a una mano", "MPKE", { u: true, alt: false }],
      ["Aperturas a una mano", "PEM", { u: true, alt: false }],
      ["Press Landmine", "B", { u: true }],
      ["Press inclinado Landmine", "B", { u: true }],
      ["Flexiones en suspensión", "T", {}],
      ["Aperturas en suspensión", "T", {}],
      ["Press con balón contra la pared", "L", { l: 1 }],
      ["Lanzamiento de balón contra la pared", "L", { l: 2, noExec: true, reps: "8-10" }],
      ["Press isométrico contra la pared", "C", { l: 1, noExec: true, reps: "30-45 s" }],
      ["Press guillotina", "BMS", { a: true, l: 3, cue: "Baja la barra hacia la parte alta del pecho con cargas moderadas y control total." }],
      ["Press de banca pies elevados", "BM", { a: true }],
      ["Aperturas en banco plano con rotación", "M", { u: true }],
    ],
  },
  {
    name: "Espalda dorsal",
    cue: "Inicia el tirón con las escápulas, lleva los codos hacia las caderas y evita balancear el torso.",
    sets: "3", reps: "8-12", rest: 90,
    axis: ["", "agarre prono", "agarre supino", "agarre neutro"],
    bases: [
      ["Dominadas", "CEQ", { a: true, l: 3 }],
      ["Dominadas lastradas", "C", { a: true, l: 3, reps: "5-8" }],
      ["Jalón al pecho", "PQE", { a: true }],
      ["Jalón tras nuca", "PQ", { l: 2 }],
      ["Jalón a una mano", "PE", { u: true, alt: false }],
      ["Jalón con brazos rectos", "PE", { cue: "Brazos casi rectos y cadera quieta: el movimiento sale del hombro, no del codo." }],
      ["Pullover alto", "PE", {}],
      ["Remo Gironda", "PQE", { a: true }],
      ["Remo a una mano", "MPKE", { u: true, alt: false }],
      ["Remo con pecho apoyado", "MQB", { a: true }],
      ["Remo inclinado", "BMS", { a: true }],
      ["Remo Pendlay", "B", { a: true, l: 3, reps: "6-8" }],
      ["Remo en T", "BQ", { a: true }],
      ["Remo Landmine", "B", { u: true }],
      ["Remo convergente", "Q", { u: true }],
      ["Remo invertido", "CTB", { a: true, l: 1 }],
      ["Remo en suspensión", "T", { a: true, l: 1 }],
      ["Rack pull", "BS", { a: true, l: 3, reps: "5-8" }],
      ["Retracción escapular en jalón", "PE", { l: 1 }],
      ["Dominadas escapulares", "C", { l: 2, reps: "8-12" }],
      ["Muscle-up", "C", { l: 3, noExec: true, reps: "3-6" }],
      ["Remo Meadows", "B", { u: true, alt: false, l: 3 }],
      ["Remo seal", "BM", { a: true }],
      ["Remo con cuerda a la cadera", "P", {}],
      ["Jalón convergente", "Q", { u: true }],
      ["Remo inclinado con torso a 45 grados", "BME", { a: true }],
      ["Extensión dorsal en banco romano", "QC", { l: 1 }],
      ["Remo a una mano con pecho apoyado", "MQ", { u: true, alt: false }],
      ["Jalón sentado en el suelo", "PE", { a: true }],
      ["Remo anclado bajo", "E", { a: true, l: 1 }],
    ],
  },
  {
    name: "Espalda alta y trapecios",
    cue: "Junta las escápulas sin encoger el cuello y controla la vuelta; la zona alta de la espalda manda, no los brazos.",
    sets: "3", reps: "10-15", rest: 60,
    axis: ["", "agarre prono", "agarre neutro"],
    bases: [
      ["Encogimientos", "BMSQPMKE", { a: true }],
      ["Encogimientos tras la espalda", "BSM", { a: true }],
      ["Encogimiento a una mano", "MPK", { u: true, alt: false }],
      ["Remo al mentón", "BMPEK", { a: true, cue: "Sube los codos por encima de las muñecas sin pasar de la altura del pecho si molesta el hombro." }],
      ["Remo alto", "PEQ", { a: true }],
      ["Face pull", "PE", { cue: "Tira hacia la frente separando las manos y rotando los hombros hacia fuera al final." }],
      ["Retracción escapular", "PEQ", { l: 1 }],
      ["Remo con codos abiertos", "MPQE", { u: true }],
      ["Elevación en Y", "MEP", { l: 1, reps: "12-15" }],
      ["Elevación en T", "ME", { l: 1, reps: "12-15" }],
      ["Elevación en W", "ME", { l: 1, reps: "12-15" }],
      ["Paseo del granjero", "MKB", { noExec: true, reps: "30-45 s", cue: "Camina erguido con los hombros lejos de las orejas y el agarre firme." }],
      ["Rack pull", "BS", { a: true, l: 3, reps: "5-8" }],
      ["Peso muerto", "BKM", { a: true, l: 3, reps: "5-8" }],
      ["Remo Pendlay", "B", { a: true, l: 3, reps: "6-8" }],
      ["Remo en T con codos abiertos", "BQ", {}],
      ["Encogimiento escapular colgado", "C", { l: 2 }],
      ["Retracción escapular en suspensión", "T", { l: 1 }],
      ["Remo invertido con codos abiertos", "CT", { l: 1 }],
      ["Elevación escapular en fondos", "CQ", { l: 2 }],
      ["Remo seal con codos abiertos", "BM", {}],
      ["Aperturas inversas", "QME", { u: true }],
      ["Band pull-apart", "E", { l: 1, reps: "15-20" }],
      ["Remo alto a una mano", "PM", { u: true, alt: false }],
      ["Encogimientos lastrados", "D", { u: true }],
      ["Caminata con peso sobre la cabeza", "BMK", { noExec: true, reps: "20-30 s" }],
      ["Remo inclinado con codos abiertos", "BME", {}],
      ["Encogimientos inclinado", "BM", { a: true }],
      ["Face pull sentado", "PE", {}],
      ["Retracción escapular tumbado", "ME", { l: 1 }],
    ],
  },
  {
    name: "Hombro anterior",
    cue: "Costillas abajo y glúteo firme: empuja en vertical sin arquear la zona lumbar.",
    sets: "3", reps: "8-12", rest: 90,
    axis: ["", "agarre neutro", "agarre prono"],
    bases: [
      ["Press militar", "BMSKE", { a: true }],
      ["Press militar sentado", "BMSQ", { a: true }],
      ["Press Arnold", "MK", { u: true }],
      ["Press tras nuca", "BSM", { l: 3, cue: "Solo si tu movilidad lo permite sin dolor; baja hasta la altura de las orejas." }],
      ["Press Landmine", "B", { u: true }],
      ["Press a una mano", "MKPE", { u: true, alt: false }],
      ["Elevación frontal", "BMPE DK".replace(" ", ""), { u: true }],
      ["Elevación frontal inclinada", "MP", { u: true }],
      ["Press de hombro convergente", "Q", { l: 1 }],
      ["Flexiones pike", "C", { l: 2 }],
      ["Flexiones en pino asistidas", "C", { l: 3, reps: "5-8" }],
      ["Press Z", "BMK", { a: true, l: 3 }],
      ["Press Bradford", "B", { l: 3 }],
      ["Push press", "BMK", { l: 3, noExec: true, reps: "5-8" }],
      ["Elevación frontal lastrada", "D", {}],
      ["Elevación frontal en polea baja", "P", { u: true, alt: false }],
      ["Press inclinado con agarre cerrado", "BM", {}],
      ["Fondos verticales", "CQ", { l: 3 }],
      ["Press de hombro en suspensión", "T", { l: 1 }],
      ["Elevación frontal en suspensión", "T", { l: 1 }],
      ["Lanzamiento de balón sobre la cabeza", "L", { noExec: true, reps: "8-10" }],
      ["Press isométrico contra la pared", "C", { l: 1, noExec: true, reps: "30-45 s" }],
      ["Elevación frontal isométrica", "MDE", { noExec: true, reps: "20-30 s" }],
      ["Press alternado", "MK", { u: true, alt: false }],
      ["Press militar con piernas en tijera", "BMK", { a: true }],
      ["Elevación frontal con rotación", "MD", { u: true }],
      ["Press de hombro sentado sin respaldo", "BMK", { a: true }],
      ["Elevación frontal tumbado en banco inclinado", "MP", { u: true }],
    ],
  },
  {
    name: "Hombro lateral",
    cue: "Sube los codos hasta la altura del hombro liderando con el meñique ligeramente arriba, sin balanceo del torso.",
    sets: "4", reps: "12-15", rest: 60,
    axis: ["", "agarre neutro", "agarre prono"],
    bases: [
      ["Elevaciones laterales", "MPEK", { a: true, u: true }],
      ["Elevación lateral sentado", "ME", { a: true }],
      ["Elevación lateral inclinada", "MP", { u: true, alt: false }],
      ["Elevación lateral guiada", "Q", { l: 1 }],
      ["Elevación lateral en polea tras la espalda", "P", { u: true, alt: false }],
      ["Elevación lateral egipcia", "P", { u: true, alt: false }],
      ["Remo al mentón", "BMPE", { a: true }],
      ["Elevación lateral parcial", "MP", { reps: "15-20" }],
      ["Elevación lateral con torso apoyado", "M", { u: true, alt: false }],
      ["Elevación en Y", "MEP", { l: 1 }],
      ["Elevación lateral en suspensión", "T", { l: 1 }],
      ["Elevación lateral isométrica", "ME", { noExec: true, reps: "20-30 s" }],
      ["Elevación lateral con disco", "D", { u: true }],
      ["Elevación lateral a 45 grados", "MP", { u: true }],
      ["Elevación lateral en banco inclinado", "M", { u: true, alt: false }],
      ["Aperturas laterales cruzadas", "PE", {}],
      ["Elevación lateral con kettlebell invertida", "K", { u: true, alt: false, l: 3 }],
      ["Caminata con peso sobre la cabeza", "MK", { noExec: true, reps: "20-30 s" }],
      ["Press Bradford", "B", { l: 3, reps: "8-10" }],
      ["Elevación lateral con banda tras la espalda", "E", { u: true, alt: false }],
      ["Remo alto", "PMQ", { a: true }],
      ["Elevación lateral mecánica", "MP", { reps: "12-15" }],
      ["Elevación lateral tumbado de lado", "M", { u: true, alt: false }],
      ["Elevación lateral baja", "P", { u: true, alt: false }],
      ["Press militar", "BMK", { a: true, reps: "8-10" }],
      ["Elevación lateral con pausa en banco", "ME", { a: true }],
    ],
  },
  {
    name: "Hombro posterior",
    cue: "Abre los brazos desde el hombro juntando las escápulas; si el trapecio manda, baja la carga.",
    sets: "4", reps: "12-15", rest: 60,
    axis: ["", "agarre neutro", "agarre prono"],
    bases: [
      ["Pájaros", "MPE", { u: true, a: true }],
      ["Pájaros sentado", "ME", { a: true }],
      ["Pájaros en banco inclinado", "M", { a: true }],
      ["Pájaros a una mano", "PME", { u: true, alt: false }],
      ["Aperturas inversas", "QME", { u: true, a: true }],
      ["Face pull", "PE", { a: true }],
      ["Remo con codos abiertos", "MPQ", { u: true, a: true }],
      ["Elevación en Y", "MEP", { l: 1 }],
      ["Elevación en T", "ME", { l: 1 }],
      ["Elevación en W", "ME", { l: 1 }],
      ["Band pull-apart", "E", { l: 1, reps: "15-20" }],
      ["Pájaros en suspensión", "T", { l: 1 }],
      ["Remo invertido", "CT", { l: 1 }],
      ["Retracción escapular", "PE", { l: 1 }],
      ["Aperturas inversas cruzadas", "PE", {}],
      ["Pájaros lastrados", "D", { u: true }],
      ["Remo alto a la cara", "PE", {}],
      ["Pájaros isométricos", "ME", { noExec: true, reps: "20-30 s" }],
      ["Rotación externa", "PEM", { u: true, alt: false, l: 1, reps: "12-15", cue: "Codo pegado al costado y rotación lenta: es trabajo de manguito rotador, carga ligera." }],
      ["Rotación externa tumbado de lado", "M", { u: true, alt: false, l: 1 }],
      ["Rotación externa a 90 grados", "PEM", { u: true, alt: false, l: 2 }],
      ["Press tras nuca", "BS", { l: 3, reps: "8-10" }],
      ["Jalón tras nuca", "PQ", { reps: "10-12" }],
      ["Remo seal con codos abiertos", "BM", {}],
      ["Elevación posterior inclinada", "M", { u: true, alt: false }],
      ["Face pull sentado", "PE", {}],
      ["Pájaros en polea alta cruzada", "P", {}],
      ["Aperturas inversas tumbado", "ME", {}],
      ["Pájaros con pecho apoyado", "M", {}],
      ["Remo invertido con codos abiertos", "CT", { l: 1 }],
      ["Elevación posterior baja", "P", { u: true, alt: false }],
      ["Aperturas inversas sentado", "ME", { a: true }],
      ["Pájaros en banco inclinado a una mano", "M", { u: true, alt: false }],
      ["Aperturas inversas en banco inclinado", "ME", { a: true }],
      ["Face pull con rotación externa", "PE", {}],
      ["Remo con codos abiertos sentado", "PQE", { a: true }],
      ["Elevación posterior tumbado prono", "ME", { u: true }],
      ["Pájaros prono en banco", "M", { a: true }],
      ["Rotación externa en banco inclinado", "M", { u: true, alt: false, l: 1 }],
      ["Aperturas inversas isométricas", "ME", { noExec: true, reps: "20-30 s" }],
    ],
  },
  {
    name: "Bíceps",
    cue: "Codos quietos junto al torso, supina al subir y baja en 2-3 segundos sin soltar la tensión.",
    sets: "3", reps: "10-12", rest: 60,
    axis: ["", "agarre cerrado", "agarre amplio"],
    bases: [
      ["Curl", "BZMPEK", { a: true, u: true }],
      ["Curl alternado", "MKE", { u: true, alt: false }],
      ["Curl inclinado", "MPE", { u: true }],
      ["Curl predicador", "BZMQP", { a: true, u: true }],
      ["Curl concentrado", "MPE", { u: true, alt: false }],
      ["Curl araña", "BZM", { a: true }],
      ["Curl alto", "PE", { u: true }],
      ["Curl a una mano", "PME", { u: true, alt: false }],
      ["Curl martillo", "MPEK", { u: true, cue: "Agarre neutro durante todo el recorrido, sin balancear el torso." }],
      ["Curl inverso", "BZMP", { a: true, u: true, cue: "Agarre prono: trabaja braquial y antebrazo además del bíceps." }],
      ["Curl Zottman", "M", { u: true }],
      ["Curl 21", "BZMP", { a: true, reps: "21" }],
      ["Curl con arrastre", "BZMP", { a: true }],
      ["Curl tras la espalda", "PE", { u: true, alt: false }],
      ["Curl guiado", "Q", { u: true, l: 1 }],
      ["Curl lastrado", "D", {}],
      ["Curl Landmine", "B", { u: true }],
      ["Curl en suspensión", "T", { l: 1 }],
      ["Dominadas supinas", "CE", { l: 3, reps: "6-10" }],
      ["Remo supino", "BM", { reps: "8-10" }],
      ["Curl isométrico", "MEB", { noExec: true, reps: "20-30 s" }],
      ["Curl de pie resistido", "E", { a: true, l: 1 }],
      ["Curl inclinado alternado", "M", { u: true, alt: false }],
      ["Curl predicador a una mano", "MP", { u: true, alt: false }],
      ["Curl sentado", "MPE", { a: true, u: true }],
      ["Curl con cuerda", "P", {}],
      ["Curl en banco inclinado con polea", "P", { u: true }],
      ["Curl de pie con kettlebell invertida", "K", { u: true, l: 3 }],
    ],
  },
  {
    name: "Tríceps",
    cue: "Codos fijos y pegados al cuerpo: solo se mueve el antebrazo, con extensión completa sin bloquear de golpe.",
    sets: "3", reps: "10-12", rest: 60,
    axis: ["", "agarre prono", "agarre supino", "agarre neutro"],
    bases: [
      ["Extensión de tríceps", "PE", { a: true, u: true }],
      ["Extensión sobre la cabeza", "MPEKBZ", { u: true }],
      ["Press francés", "BZMP", { a: true }],
      ["Fondos", "CQE", { l: 3, reps: "8-12", cue: "Torso vertical para cargar el tríceps; baja hasta 90 grados de codo." }],
      ["Fondos entre bancos", "CD", { l: 1 }],
      ["Press con agarre cerrado", "BMS", { reps: "8-10" }],
      ["Patada de tríceps", "MPEK", { u: true, alt: false }],
      ["Extensión a una mano", "PME", { u: true, alt: false }],
      ["Extensión guiada", "Q", { l: 1 }],
      ["Press JM", "BZS", { l: 3, reps: "8-10" }],
      ["Extensión tras nuca a una mano", "MP", { u: true, alt: false }],
      ["Flexiones diamante", "C", { l: 2 }],
      ["Flexiones con agarre cerrado", "C", { l: 1 }],
      ["Press en el suelo con agarre cerrado", "BM", { reps: "8-10" }],
      ["Extensión con cuerda", "P", {}],
      ["Tate press", "M", { u: true }],
      ["Extensión inclinada", "PE", { u: true }],
      ["Extensión isométrica", "EP", { noExec: true, reps: "20-30 s" }],
      ["Press California", "BZ", { l: 3 }],
      ["Fondos en suspensión", "T", { l: 2 }],
      ["Extensión en suspensión", "T", { l: 1 }],
      ["Press lastrado", "D", {}],
      ["Extensión con banda sobre la cabeza", "E", { u: true }],
      ["Extensión unilateral alta", "P", { u: true, alt: false }],
      ["Press francés inclinado", "BZM", { a: true }],
      ["Extensión tumbado a una mano", "MP", { u: true, alt: false }],
      ["Fondos asistidos", "QE", { l: 1 }],
      ["Extensión con barra recta", "P", { a: true }],
    ],
  },
  {
    name: "Antebrazo",
    cue: "Movimiento solo de muñeca o de agarre, lento y sin dolor articular; la carga manda menos que el control.",
    sets: "3", reps: "12-15", rest: 60,
    bases: [
      ["Curl de muñeca", "BZMP", { u: true }],
      ["Curl de muñeca inverso", "BZMP", { u: true }],
      ["Curl de muñeca tras la espalda", "B", {}],
      ["Curl de muñeca a una mano", "MP", { u: true, alt: false }],
      ["Desviación radial", "MK", { u: true, alt: false }],
      ["Desviación cubital", "MK", { u: true, alt: false }],
      ["Pronación", "MK", { u: true, alt: false }],
      ["Supinación", "MK", { u: true, alt: false }],
      ["Rotación de muñeca", "DM", { u: true }],
      ["Agarre isométrico", "MKB", { noExec: true, reps: "30-45 s" }],
      ["Paseo del granjero", "MK", { noExec: true, reps: "30-45 s" }],
      ["Cuelgue de barra", "C", { noExec: true, reps: "30-60 s" }],
      ["Cuelgue a una mano", "C", { u: true, alt: false, noExec: true, reps: "15-30 s" }],
      ["Pinza lastrada", "D", { u: true, alt: false, noExec: true, reps: "20-30 s" }],
      ["Curl inverso", "BZMPE", { u: true }],
      ["Curl martillo", "MPE", { u: true }],
      ["Rodillo de muñeca", "RD", { reps: "2-3 vueltas" }],
      ["Extensión de dedos", "E", { u: true, reps: "15-20" }],
      ["Flexión de dedos", "E", { u: true, reps: "15-20" }],
      ["Dominadas con toalla", "C", { l: 3, reps: "5-8" }],
      ["Peso muerto con agarre grueso", "B", { l: 3, reps: "5-8" }],
      ["Encogimientos con agarre grueso", "BM", {}],
      ["Curl de dedos", "BM", { u: true }],
      ["Extensión de muñeca en polea", "P", { u: true }],
      ["Flexión de muñeca en polea", "P", { u: true }],
      ["Rotación de antebrazo", "K", { u: true, alt: false }],
      ["Apertura de mano", "E", { u: true, reps: "15-20" }],
      ["Caminata con pinza", "DM", { noExec: true, reps: "20-30 s" }],
      ["Curl de muñeca sentado", "BZMP", { u: true }],
      ["Agarre con toalla colgado", "C", { noExec: true, reps: "20-40 s" }],
    ],
  },
  {
    name: "Cuádriceps",
    cue: "Rodillas en línea con las puntas, torso firme y empuja el suelo con todo el pie sin despegar el talón.",
    sets: "4", reps: "8-12", rest: 120,
    axis: ["", "pies juntos", "pies separados"],
    bases: [
      ["Sentadilla", "BSMK", { a: true }],
      ["Sentadilla frontal", "BSMK", { a: true, l: 3 }],
      ["Sentadilla goblet", "MKD", { a: true, l: 1 }],
      ["Sentadilla búlgara", "MKBC", { u: true, alt: false }],
      ["Zancada", "MKBC", { u: true }],
      ["Zancada inversa", "MKBC", { u: true }],
      ["Zancada lateral", "MKC", { u: true }],
      ["Prensa de piernas", "Q", { a: true, l: 1 }],
      ["Sentadilla hack", "QSB", { a: true }],
      ["Extensión de cuádriceps", "QE", { u: true, reps: "12-15" }],
      ["Sentadilla guiada", "Q", { a: true, l: 1 }],
      ["Sentadilla sumo", "BMK", {}],
      ["Sentadilla con talones elevados", "BMKC", { a: true }],
      ["Sentadilla española", "EC", { l: 2, reps: "12-15" }],
      ["Sentadilla sissy", "CE", { l: 3, reps: "8-12" }],
      ["Step-up", "MKC", { u: true }],
      ["Sentadilla a una pierna", "CM", { u: true, alt: false, l: 3, reps: "5-8 por pierna" }],
      ["Sentadilla Zercher", "B", { l: 3 }],
      ["Sentadilla sobre la cabeza", "BMK", { l: 3, reps: "6-8" }],
      ["Sentadilla en suspensión", "T", { l: 1 }],
      ["Sentadilla isométrica en pared", "C", { l: 1, noExec: true, reps: "40-60 s" }],
      ["Zancada caminando", "MKB", { u: true, alt: false }],
      ["Sentadilla pendular", "Q", { a: true }],
      ["Prensa a una pierna", "Q", { u: true, alt: false }],
      ["Sentadilla con salto", "C", { noExec: true, reps: "10-15" }],
      ["Zancada con salto", "C", { noExec: true, reps: "10-12" }],
      ["Sentadilla a cajón", "BMS", { a: true }],
      ["Sentadilla parcial", "BSQ", { a: true, reps: "10-15" }],
      ["Extensión de cuádriceps a una pierna", "QE", { u: true, alt: false, reps: "12-15" }],
      ["Sentadilla búlgara con talón elevado", "MKC", { u: true, alt: false }],
    ],
  },
  {
    name: "Isquiosurales y femoral",
    cue: "Bisagra de cadera con la espalda neutra: empuja la cadera atrás hasta notar el estiramiento del femoral.",
    sets: "3", reps: "8-12", rest: 90,
    axis: ["", "pies juntos", "posición sumo"],
    bases: [
      ["Peso muerto rumano", "BMKS", { a: true }],
      ["Peso muerto con piernas rígidas", "BMK", { a: true }],
      ["Curl femoral tumbado", "QE", { u: true, reps: "10-15" }],
      ["Curl femoral sentado", "Q", { u: true, reps: "10-15" }],
      ["Curl femoral de pie", "QPE", { u: true, alt: false, reps: "10-15" }],
      ["Curl nórdico", "CE", { l: 3, reps: "4-6", cue: "Baja lo más lento posible desde las rodillas; usa banda o apoyo si lo necesitas." }],
      ["Buenos días", "BSM", { a: true, l: 3 }],
      ["Hiperextensión", "QC", { l: 1, reps: "12-15" }],
      ["Curl femoral deslizante", "C", { u: true, reps: "8-12" }],
      ["Peso muerto a una pierna", "MKB", { u: true, alt: false }],
      ["Curl femoral a una pierna", "QE", { u: true, alt: false, reps: "10-15" }],
      ["Peso muerto sumo", "BKM", { l: 3, reps: "5-8" }],
      ["Peso muerto convencional", "BK", { l: 3, reps: "5-8" }],
      ["Rack pull", "BS", { l: 3, reps: "5-8" }],
      ["Curl femoral en suspensión", "T", { u: true }],
      ["Buenos días sentado", "BM", { l: 2 }],
      ["Curl femoral isométrico", "QE", { noExec: true, reps: "20-30 s" }],
      ["Deslizamiento de talones", "C", { reps: "10-15" }],
      ["Peso muerto resistido", "E", { a: true, l: 1 }],
      ["Hiperextensión inversa", "QC", { reps: "12-15" }],
      ["Curl femoral entre los pies", "M", { reps: "10-15" }],
      ["Curl femoral lastrado", "D", { reps: "10-15" }],
      ["Puente a una pierna", "C", { u: true, alt: false }],
      ["Peso muerto rumano con déficit", "BMK", { l: 3 }],
      ["Buenos días resistido", "E", { l: 1 }],
      ["Peso muerto rumano alternado", "MK", { u: true, alt: false }],
      ["Curl femoral bajo", "PE", { u: true, alt: false, reps: "10-15" }],
      ["Bisagra de cadera con palo", "C", { l: 1, reps: "10-12", cue: "Patrón técnico: palo en contacto con cabeza, espalda alta y sacro durante todo el recorrido." }],
    ],
  },
  {
    name: "Glúteo",
    cue: "Aprieta el glúteo arriba 1 segundo con la pelvis en retroversión, sin arquear la zona lumbar.",
    sets: "3", reps: "10-12", rest: 90,
    bases: [
      ["Hip thrust", "BMSQE", { u: true }],
      ["Puente de glúteo", "BMEC", { u: true }],
      ["Puente a una pierna", "CM", { u: true, alt: false }],
      ["Patada de glúteo", "PEQ", { u: true, alt: false, reps: "12-15" }],
      ["Abducción de cadera", "QE", { u: true, reps: "15-20" }],
      ["Abducción tumbado de lado", "EC", { u: true, alt: false, reps: "15-20" }],
      ["Sentadilla sumo", "BMK", {}],
      ["Zancada inversa", "MKB", { u: true }],
      ["Sentadilla búlgara", "MKC", { u: true, alt: false }],
      ["Peso muerto rumano", "BMK", {}],
      ["Step-up alto", "MKC", { u: true }],
      ["Frog pump", "CME", { reps: "15-20" }],
      ["Hip thrust a una pierna", "MC", { u: true, alt: false }],
      ["Extensión de cadera", "PE", { u: true, alt: false, reps: "12-15" }],
      ["Abducción en polea", "PE", { u: true, alt: false, reps: "12-15" }],
      ["Caminata lateral", "E", { noExec: true, reps: "12-15 por lado" }],
      ["Sentadilla resistida en rodillas", "E", { reps: "12-15" }],
      ["Puente resistido en rodillas", "E", { reps: "15-20" }],
      ["Hiperextensión de glúteo", "QC", { reps: "12-15" }],
      ["Peso muerto sumo", "BK", { l: 3, reps: "6-8" }],
      ["Zancada lateral", "MKC", { u: true }],
      ["Sentadilla a cajón", "BM", {}],
      ["Patada guiada", "Q", { u: true, alt: false, reps: "12-15" }],
      ["Abducción sentado", "QE", { reps: "15-20" }],
      ["Puente isométrico", "CE", { noExec: true, reps: "40-60 s" }],
      ["Sentadilla goblet", "MK", { l: 1 }],
      ["Zancada cruzada", "MKC", { u: true }],
      ["Extensión de cadera en suspensión", "T", { u: true }],
      ["Puente en suspensión", "T", { u: true }],
      ["Hip thrust guiado", "Q", { l: 1 }],
    ],
  },
  {
    name: "Gemelo y sóleo",
    cue: "Recorrido completo: estira abajo 1 segundo y sube hasta la punta sin rebotar.",
    sets: "4", reps: "12-15", rest: 60,
    axis: ["", "puntas hacia dentro", "puntas hacia fuera"],
    bases: [
      ["Elevación de gemelos de pie", "QMBSC", { a: true }],
      ["Elevación de gemelos sentado", "QMBD", { a: true }],
      ["Elevación de gemelos guiada", "Q", { a: true }],
      ["Elevación de gemelos a una pierna", "CMK", { u: true, alt: false }],
      ["Elevación de gemelos en escalón", "CM", { a: true, u: true }],
      ["Elevación de gemelos tipo burro", "QCM", { a: true }],
      ["Elevación de gemelos isométrica", "CM", { noExec: true, reps: "40-60 s" }],
      ["Saltos de gemelo", "C", { noExec: true, reps: "20-30" }],
      ["Caminata de puntillas", "MKC", { noExec: true, reps: "30-45 s" }],
      ["Elevación de gemelos asistida", "E", { a: true, u: true }],
      ["Elevación de gemelos guiada de pie", "S", { a: true }],
      ["Elevación de gemelos sentado a una pierna", "M", { u: true, alt: false }],
      ["Elevación de sóleo sentado", "QM", { a: true, cue: "Rodilla flexionada a 90 grados para cargar el sóleo." }],
      ["Elevación de tibial anterior", "CE", { l: 1, reps: "15-20" }],
      ["Elevación de gemelos inclinado", "C", { a: true }],
      ["Elevación de gemelos con déficit", "CM", { a: true, u: true }],
      ["Elevación de gemelos parcial alta", "CMQ", { reps: "15-20" }],
      ["Elevación de gemelos en máquina hack", "Q", { a: true }],
      ["Elevación de gemelos lastrada", "D", { a: true }],
      ["Caminata de talones", "C", { noExec: true, reps: "30-45 s" }],
      ["Elevación de gemelos en suspensión", "T", { l: 1 }],
      ["Elevación de gemelos con kettlebell", "K", { u: true }],
      ["Elevación de sóleo con banda", "E", { a: true }],
      ["Elevación de gemelos alternada", "MC", { u: true, alt: false }],
      ["Elevación de gemelos guiada a una pierna", "Q", { u: true, alt: false }],
    ],
  },
  {
    name: "Abdomen y core",
    cue: "Exhala al contraer, pelvis neutra y sin tirar del cuello; el core estabiliza, no solo flexiona.",
    sets: "3", reps: "12-15", rest: 60,
    bases: [
      ["Crunch", "CPEQ", { u: true }],
      ["Crunch inverso", "C", {}],
      ["Elevación de piernas colgado", "C", { l: 3, reps: "8-12" }],
      ["Elevación de rodillas colgado", "C", { reps: "10-15" }],
      ["Plancha", "CE", { l: 1, noExec: true, reps: "40-60 s" }],
      ["Plancha lateral", "C", { u: true, alt: false, noExec: true, reps: "30-45 s por lado" }],
      ["Despliegue abdominal", "W", { l: 3, reps: "6-10" }],
      ["Crunch alto", "P", {}],
      ["Giro ruso", "MDC", { u: true, alt: false }],
      ["Pallof press", "PE", { u: true, alt: false }],
      ["Dead bug", "C", { l: 1, u: true, alt: false }],
      ["Bird dog", "C", { l: 1, u: true, alt: false }],
      ["Mountain climbers", "C", { noExec: true, reps: "30-45 s" }],
      ["Toque de talones", "C", { u: true, alt: false, reps: "16-20" }],
      ["Crunch bicicleta", "C", { u: true, alt: false, reps: "16-20" }],
      ["Elevación de piernas tumbado", "C", {}],
      ["Tijeras", "C", { u: true, alt: false, reps: "16-20" }],
      ["Hollow hold", "C", { noExec: true, reps: "30-45 s" }],
      ["Crunch guiado", "Q", { l: 1 }],
      ["Rotación de tronco", "PE", { u: true, alt: false }],
      ["Leñador", "PE", { u: true, alt: false }],
      ["Plancha con toque de hombro", "C", { u: true, alt: false, reps: "16-20" }],
      ["Crunch declinado", "CMD", {}],
      ["Sit-up", "CMD", {}],
      ["V-ups", "C", { l: 3, reps: "10-12" }],
      ["Plancha en suspensión", "T", { noExec: true, reps: "30-45 s" }],
      ["Crunch en suspensión", "T", {}],
      ["Caminata con peso a un lado", "MK", { u: true, alt: false, noExec: true, reps: "30-45 s" }],
      ["Pallof press isométrico", "PE", { u: true, alt: false, noExec: true, reps: "20-30 s por lado" }],
      ["Elevación de piernas en paralelas", "C", { reps: "10-15" }],
      ["Dragon flag", "C", { l: 3, reps: "4-6" }],
      ["L-sit", "C", { l: 3, noExec: true, reps: "15-30 s" }],
      ["Crunch lastrado", "D", {}],
      ["Paseo del granjero", "MK", { noExec: true, reps: "30-45 s" }],
      ["Crunch oblicuo", "CPE", { u: true, alt: false }],
      ["Elevación de rodillas en paralelas", "C", { reps: "10-15" }],
      ["Plancha con elevación de pierna", "C", { u: true, alt: false, reps: "12-16" }],
      ["Crunch inverso en banco declinado", "C", {}],
      ["Toque de pies", "CMD", { reps: "12-15" }],
      ["Plancha sobre antebrazos", "C", { l: 1, noExec: true, reps: "40-60 s" }],
      ["Crunch con piernas elevadas", "CPE", {}],
      ["Rotación de tronco sentado", "MDC", { u: true, alt: false }],
      ["Elevación de piernas alternada", "C", { u: true, alt: false, reps: "14-18" }],
    ],
  },
  {
    name: "Cuello",
    cue: "Movimiento lento y controlado, sin forzar el rango ni usar impulso; detente si aparece dolor o mareo.",
    sets: "3", reps: "12-20", rest: 60,
    executions: ["", "pausa de 2 s", "pausa de 5 s", "tempo 3-1-3", "tempo 2-2-2", "pausa de 3 s", "tempo 4-2-4", "contracción de 3 s"],
    bases: [
      ["Flexión de cuello", "CEPQD", { l: 1 }],
      ["Extensión de cuello", "CEPQD", { l: 1 }],
      ["Flexión lateral de cuello", "CEPQ", { u: true, alt: false, l: 1 }],
      ["Rotación de cuello", "CE", { u: true, alt: false, l: 1 }],
      ["Flexión isométrica de cuello", "CE", { noExec: true, reps: "20-30 s" }],
      ["Extensión isométrica de cuello", "CE", { noExec: true, reps: "20-30 s" }],
      ["Flexión lateral isométrica", "CE", { u: true, alt: false, noExec: true, reps: "20-30 s por lado" }],
      ["Flexión de cuello lastrada", "HD", { l: 2 }],
      ["Extensión de cuello lastrada", "HD", { l: 2 }],
      ["Puente de cuello", "C", { l: 3, reps: "8-12" }],
      ["Flexión de cuello tumbado", "CD", { l: 1 }],
      ["Extensión de cuello tumbado", "CD", { l: 1 }],
      ["Flexión de cuello sentado", "PEQ", { l: 1 }],
      ["Extensión de cuello sentado", "PEQ", { l: 1 }],
      ["Rotación resistida de cuello", "E", { u: true, alt: false, l: 1 }],
      ["Flexión diagonal de cuello", "CEP", { u: true, alt: false }],
      ["Extensión diagonal de cuello", "CEP", { u: true, alt: false }],
      ["Protracción cervical", "CE", { l: 1 }],
      ["Retracción cervical", "CE", { l: 1 }],
      ["Flexión guiada de cuello", "Q", { l: 1 }],
      ["Extensión guiada de cuello", "Q", { l: 1 }],
      ["Flexión lateral guiada", "Q", { u: true, alt: false, l: 1 }],
      ["Isométrico cervical en cuatro direcciones", "CE", { noExec: true, reps: "15-20 s por dirección" }],
      ["Flexión de cuello con carga", "D", {}],
      ["Extensión de cuello con carga", "D", {}],
      ["Flexión lateral con carga", "D", { u: true, alt: false }],
      ["Flexión de cuello con toalla", "C", { l: 1 }],
      ["Extensión de cuello con toalla", "C", { l: 1 }],
      ["Rotación isométrica de cuello", "CE", { u: true, alt: false, noExec: true, reps: "15-20 s por lado" }],
      ["Flexión parcial de cuello", "CEP", { l: 1 }],
      ["Flexión de cuello en banco inclinado", "CD", { l: 1 }],
      ["Extensión de cuello en banco inclinado", "CD", { l: 1 }],
      ["Flexión lateral tumbado", "CD", { u: true, alt: false, l: 1 }],
      ["Rotación de cuello sentado", "CE", { u: true, alt: false, l: 1 }],
      ["Flexión resistida de cuello", "EP", { l: 1 }],
      ["Extensión resistida de cuello", "EP", { l: 1 }],
    ],
  },
  {
    name: "Cardio y funcional",
    cue: "Ritmo sostenible con buena técnica; sube la intensidad solo si mantienes la postura y la respiración controlada.",
    sets: "4", reps: "30-60 s", rest: 60,
    executions: ["", "intervalos 30 s / 30 s", "intervalos 40 s / 20 s", "intervalos 1 min / 1 min", "ritmo constante", "ritmo progresivo", "intervalos 20 s / 10 s", "intervalos 45 s / 15 s", "fartlek", "ritmo alto constante"],
    bases: [
      ["Caminata inclinada", "I", { l: 1 }],
      ["Carrera", "I", {}],
      ["Sprint", "I", { l: 3, reps: "20-30 s" }],
      ["Pedaleo", "Y", { l: 1 }],
      ["Pedaleo de pie", "Y", {}],
      ["Remo", "G", {}],
      ["Pedaleo elíptico", "J", { l: 1 }],
      ["Subida de escalones", "U", {}],
      ["Saltar a la comba", "C", {}],
      ["Burpees", "C", { reps: "10-15" }],
      ["Mountain climbers", "C", {}],
      ["Jumping jacks", "C", { l: 1 }],
      ["Sentadilla con salto", "C", { reps: "10-15" }],
      ["Zancada con salto", "C", { reps: "10-12" }],
      ["Swing", "KM", { reps: "15-20", cue: "Bisagra de cadera explosiva: la kettlebell flota por la cadera, no por los brazos." }],
      ["Swing a una mano", "K", { u: true, alt: false, reps: "10-12 por lado" }],
      ["Clean and press", "BMK", { l: 3, reps: "6-8" }],
      ["Snatch", "MKB", { u: true, l: 3, reps: "6-8" }],
      ["Thruster", "BMK", { reps: "8-12" }],
      ["Empuje de trineo", "N", { reps: "20-30 m" }],
      ["Arrastre de trineo", "N", { reps: "20-30 m" }],
      ["Battle ropes", "R", {}],
      ["Lanzamiento de balón", "L", { reps: "10-12" }],
      ["Slam de balón", "L", { reps: "10-12" }],
      ["Paseo del granjero", "MK", {}],
      ["Caminata con peso sobre la cabeza", "MKB", {}],
      ["Step-up", "MKCX", { u: true, reps: "10-12 por pierna" }],
      ["Salto vertical", "X", { l: 3, reps: "8-10" }],
      ["Subida lastrada", "XMK", { u: true, reps: "10-12 por pierna" }],
      ["Clean", "KM", { u: true, reps: "8-10" }],
      ["Escalada en cuerda", "R", { l: 3, reps: "3-5 subidas" }],
      ["Circuito de peso corporal", "C", { l: 1 }],
      ["Remo a una mano explosivo", "MK", { u: true, alt: false, reps: "8-10 por lado" }],
      ["Sentadilla goblet rápida", "MK", { reps: "12-15" }],
    ],
  },
];

export const MUSCLE_GROUPS = GROUPS.map((g) => g.name);
export const EXERCISES_PER_GROUP = 600;

const LEVELS = ["Principiante", "Intermedio", "Avanzado"];
const BAR_LIKE = new Set(["Barra", "Barra Z", "Multipower"]);

function slug(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function normalizeSearch(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

type Combo = Omit<CatalogExercise, "id">;

function combosForGroup(group: GroupDef): Combo[][] {
  const executions = group.executions ?? TEMPO;
  return group.bases.map(([baseName, eqCodes, opts = {}]) => {
    const combos: Combo[] = [];
    const seen = new Set<string>();
    const axisValues = opts.a && group.axis ? group.axis : [""];
    const sides = opts.u ? ["", "unilateral", ...(opts.alt === false ? [] : ["alternado"])] : [""];
    for (const execution of executions) {
      if (opts.noExec && execution) continue;
      for (const axis of axisValues) {
        for (const side of sides) {
          for (const code of eqCodes.split("")) {
            const eq = EQUIPMENT[code];
            if (!eq) continue;
            const [equipment, suffix] = eq;
            if (side && BAR_LIKE.has(equipment)) continue;
            const parts = [`${baseName} ${suffix}`];
            if (axis) parts.push(axis);
            if (side) parts.push(side);
            if (execution) parts.push(execution);
            const name = parts.join(" · ");
            if (seen.has(name)) continue;
            seen.add(name);
            const baseLevel = opts.l ?? 2;
            const levelScore = execution && baseLevel === 1 ? 2 : baseLevel;
            const cues = [opts.cue ?? group.cue];
            if (side === "unilateral") cues.push("Trabaja un lado cada vez sin girar el tronco ni compensar con el otro.");
            if (side === "alternado") cues.push("Alterna lados manteniendo el mismo ritmo y recorrido en ambos.");
            if (execution) cues.push(`Ejecución: ${execution}.`);
            combos.push({
              name,
              muscleGroup: group.name,
              equipment,
              level: LEVELS[levelScore - 1] ?? "Intermedio",
              defaultSets: group.sets,
              defaultReps: opts.reps ?? group.reps,
              restSeconds: group.rest,
              instructions: cues.join(" "),
            });
          }
        }
      }
    }
    return combos;
  });
}

export function buildCatalog(): CatalogExercise[] {
  const out: CatalogExercise[] = [];
  const globalNames = new Set<string>();
  for (const group of GROUPS) {
    const byBase = combosForGroup(group);
    const picked: Combo[] = [];
    const names = globalNames;
    let round = 0;
    while (picked.length < EXERCISES_PER_GROUP) {
      let added = false;
      for (const combos of byBase) {
        const combo = combos[round];
        if (!combo || names.has(combo.name)) continue;
        names.add(combo.name);
        picked.push(combo);
        added = true;
        if (picked.length >= EXERCISES_PER_GROUP) break;
      }
      if (!added) break;
      round++;
    }
    picked.forEach((combo, i) => {
      out.push({ ...combo, id: `cat-${slug(group.name)}-${String(i + 1).padStart(4, "0")}` });
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Ejercicios BASE curados: la profundidad real de la biblioteca.     */
/* Cada base tiene ficha rica; las variantes (equipamiento × agarre × */
/* unilateral × ejecución) se etiquetan como variantes, no como       */
/* ejercicios distintos. Conteos honestos: fichas base por grupo y    */
/* nombres base distintos frente a variantes totales.                 */
/* ------------------------------------------------------------------ */

export type BaseExercise = {
  id: string;
  name: string;
  muscleGroup: string;
  equipmentOptions: string[];
  level: string;
  featured: boolean;
  primaryMuscles: string;
  secondaryMuscles: string;
  joints: string;
  cue: string;
  technique: string[];
  mistakes: string[];
  alternatives: string[];
  defaultSets: string;
  defaultReps: string;
  restSeconds: number;
};

const GROUP_ANATOMY: Record<string, {
  primary: string; secondary: string; joints: string; mistakes: string[];
}> = {
  "Pecho": {
    primary: "Pectoral mayor (porción esternal y clavicular según el ángulo)",
    secondary: "Deltoide anterior y tríceps",
    joints: "Hombro (aducción horizontal / flexión) y codo (extensión)",
    mistakes: ["Rebotar el peso en el pecho o perder el control en la bajada", "Encoger los hombros hacia las orejas y perder la retracción escapular", "Acortar el recorrido por cargar más peso del que controlas"],
  },
  "Espalda dorsal": {
    primary: "Dorsal ancho",
    secondary: "Redondo mayor, bíceps, romboides y trapecio medio",
    joints: "Hombro (extensión / aducción) y codo (flexión)",
    mistakes: ["Tirar solo con los brazos sin iniciar con las escápulas", "Balancear el torso para mover más carga", "No completar el estiramiento ni la contracción final"],
  },
  "Espalda alta y trapecios": {
    primary: "Trapecio medio e inferior y romboides",
    secondary: "Deltoide posterior y dorsal",
    joints: "Escápula (retracción / depresión) y hombro",
    mistakes: ["Encoger el cuello en lugar de juntar las escápulas", "Usar impulso y perder la pausa en la contracción", "Cargar tanto que el recorrido se queda a medias"],
  },
  "Hombro anterior": {
    primary: "Deltoide anterior",
    secondary: "Tríceps y pectoral superior",
    joints: "Hombro (flexión / abducción) y codo (extensión)",
    mistakes: ["Arquear la zona lumbar para empujar", "Encoger los hombros al final del empuje", "Bajar sin control hasta perder la tensión"],
  },
  "Hombro lateral": {
    primary: "Deltoide medio (porción lateral)",
    secondary: "Trapecio superior y supraespinoso",
    joints: "Hombro (abducción)",
    mistakes: ["Balancear el cuerpo para subir el peso", "Subir por encima de la horizontal encogiendo el trapecio", "Girar las muñecas y convertirlo en otro movimiento"],
  },
  "Hombro posterior": {
    primary: "Deltoide posterior",
    secondary: "Romboides, trapecio medio e infraespinoso",
    joints: "Hombro (abducción horizontal / rotación externa)",
    mistakes: ["Tirar con la espalda en lugar de abrir los brazos", "Doblar demasiado los codos y acortar el gesto", "Perder la pausa con las escápulas juntas"],
  },
  "Bíceps": {
    primary: "Bíceps braquial (cabeza larga y corta)",
    secondary: "Braquial anterior y braquiorradial",
    joints: "Codo (flexión) y antebrazo (supinación)",
    mistakes: ["Balancear el torso y adelantar los codos", "No estirar del todo abajo ni apretar arriba", "Convertir el curl en un remo encubierto"],
  },
  "Tríceps": {
    primary: "Tríceps braquial (cabeza larga, lateral y medial)",
    secondary: "Ancóneo y deltoide anterior en empujes",
    joints: "Codo (extensión) y hombro según la variante",
    mistakes: ["Abrir los codos y perder la línea del movimiento", "Mover el hombro en lugar de extender solo el codo", "Recortar el estiramiento por exceso de carga"],
  },
  "Antebrazo": {
    primary: "Flexores y extensores de la muñeca y los dedos",
    secondary: "Braquiorradial y pronadores/supinadores",
    joints: "Muñeca, dedos y codo según el gesto",
    mistakes: ["Usar impulso con el hombro", "Recorrido parcial sin estiramiento completo", "Descuidar el trabajo de extensores frente a flexores"],
  },
  "Cuádriceps": {
    primary: "Cuádriceps (recto femoral y vastos)",
    secondary: "Glúteo mayor, aductores y gemelos",
    joints: "Rodilla (extensión) y cadera (extensión)",
    mistakes: ["Levantar los talones o perder el apoyo completo del pie", "Dejar caer las rodillas hacia dentro", "Recortar la profundidad sin motivo técnico"],
  },
  "Isquiosurales y femoral": {
    primary: "Isquiosurales (bíceps femoral, semitendinoso y semimembranoso)",
    secondary: "Glúteo mayor y gemelos",
    joints: "Cadera (extensión) y rodilla (flexión)",
    mistakes: ["Redondear la zona lumbar en la bisagra", "Convertir el gesto en sentadilla doblando mucho las rodillas", "Bajar sin sentir el estiramiento posterior"],
  },
  "Glúteo": {
    primary: "Glúteo mayor (y medio en abducciones)",
    secondary: "Isquiosurales, aductores y core",
    joints: "Cadera (extensión / abducción / rotación externa)",
    mistakes: ["Arquear la lumbar en lugar de extender la cadera", "Empujar con la punta del pie y perder el talón", "No apretar el glúteo en la posición final"],
  },
  "Gemelo y sóleo": {
    primary: "Gastrocnemio (gemelos) y sóleo según la flexión de rodilla",
    secondary: "Plantaris y flexores del pie",
    joints: "Tobillo (flexión plantar)",
    mistakes: ["Rebotar abajo aprovechando el tendón", "Recorrido corto sin estiramiento ni pausa arriba", "Doblar las rodillas cuando toca trabajar el gemelo"],
  },
  "Abdomen y core": {
    primary: "Recto abdominal, oblicuos y transverso según el gesto",
    secondary: "Flexores de cadera y serrato",
    joints: "Columna (flexión / rotación / anti-extensión) y cadera",
    mistakes: ["Tirar del cuello con las manos", "Arquear la lumbar y perder la posición de las costillas", "Hacer repeticiones rápidas sin control de la respiración"],
  },
  "Cuello": {
    primary: "Flexores y extensores cervicales (esternocleidomastoideo, escalenos, esplenio)",
    secondary: "Trapecio superior",
    joints: "Columna cervical (flexión, extensión, inclinación y rotación)",
    mistakes: ["Cargar demasiado y mover el torso", "Recorridos bruscos sin control", "Trabajar con dolor: el cuello se entrena suave y progresivo"],
  },
  "Cardio y funcional": {
    primary: "Sistema cardiovascular y musculatura global según el gesto",
    secondary: "Core y estabilizadores",
    joints: "Cadena completa: cadera, rodilla, tobillo y hombro según el ejercicio",
    mistakes: ["Subir la intensidad perdiendo la técnica", "No dosificar intervalos y descansos", "Ignorar el calentamiento en gestos explosivos"],
  },
};

function techniqueSteps(_group: GroupDef, baseName: string, cue: string, equipment: string[]): string[] {
  const eq = equipment[0] ?? "el material elegido";
  return [
    `Preparación: ajusta ${eq.toLowerCase()} y tu posición inicial para ${baseName.toLowerCase()}; core firme y respiración controlada antes de la primera repetición.`,
    `Ejecución: ${cue}`,
    "Fase excéntrica: vuelve a la posición inicial en 2-3 segundos sin perder tensión ni la postura; el control de la bajada es la mitad del ejercicio.",
    "Cierre de la serie: detente con 0-3 repeticiones en reserva (RIR) según tu plan, anota peso y repeticiones y progresa solo cuando completes el rango con técnica limpia.",
  ];
}

let baseCache: BaseExercise[] | null = null;

export function listBaseExercises(): BaseExercise[] {
  if (baseCache) return baseCache;
  const out: BaseExercise[] = [];
  for (const group of GROUPS) {
    const anatomy = GROUP_ANATOMY[group.name] ?? {
      primary: group.name, secondary: "Musculatura estabilizadora",
      joints: "Articulaciones principales del gesto", mistakes: [],
    };
    group.bases.forEach(([baseName, eqCodes, opts = {}], index) => {
      const equipmentOptions = [...new Set(
        eqCodes.split("").map((code) => EQUIPMENT[code]?.[0]).filter((v): v is string => Boolean(v)),
      )];
      const cue = opts.cue ?? group.cue;
      const alternatives = group.bases
        .map(([n]) => n)
        .filter((n) => n !== baseName)
        .slice(0, 4);
      const emphasis = /inclinad/i.test(baseName)
        ? " — énfasis en la porción superior/clavicular según el gesto"
        : /declinad/i.test(baseName)
          ? " — énfasis en la porción inferior/esternal según el gesto"
          : /unilateral|a una mano|a una pierna/i.test(baseName)
            ? " — trabajo unilateral, corrige desequilibrios entre lados"
            : /isométric|plancha|hold/i.test(baseName)
              ? " — trabajo isométrico de estabilidad"
              : "";
      out.push({
        id: `base-${slug(group.name)}-${slug(baseName)}`,
        name: baseName,
        muscleGroup: group.name,
        equipmentOptions,
        level: LEVELS[(opts.l ?? 2) - 1] ?? "Intermedio",
        featured: index < 6,
        primaryMuscles: anatomy.primary + emphasis,
        secondaryMuscles: anatomy.secondary,
        joints: anatomy.joints,
        cue,
        technique: techniqueSteps(group, baseName, cue, equipmentOptions),
        mistakes: anatomy.mistakes,
        alternatives,
        defaultSets: group.sets,
        defaultReps: opts.reps ?? group.reps,
        restSeconds: group.rest,
      });
    });
  }
  baseCache = out;
  return out;
}

export function baseExerciseCounts(): {
  baseTotal: number;
  distinctBaseNames: number;
  featuredTotal: number;
  groups: Array<{ name: string; baseCount: number }>;
} {
  const bases = listBaseExercises();
  return {
    baseTotal: bases.length,
    distinctBaseNames: new Set(bases.map((b) => normalizeSearch(b.name))).size,
    featuredTotal: bases.filter((b) => b.featured).length,
    groups: MUSCLE_GROUPS.map((name) => ({
      name,
      baseCount: bases.filter((b) => b.muscleGroup === name).length,
    })),
  };
}
