import { addDays, todayAR } from "../dates";
import type {
  AiProject,
  AnimationClip,
  Capsule,
  Company,
  Payment,
  Plan,
  Role,
  ServiceRequest,
  Settings,
  ViewEvent,
} from "../types";

// Video de ejemplo de dominio público (CC0). En producción cada cápsula usa su propio video.
export const SAMPLE_VIDEO = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

export interface DemoUser {
  userId: string;
  email: string;
  password: string;
  role: Role;
  companyId: string | null;
}

export interface DemoStore {
  companies: Company[];
  users: DemoUser[];
  capsules: Capsule[];
  plans: Plan[];
  payments: Payment[];
  views: (ViewEvent & { userId: string })[];
  requests: ServiceRequest[];
  aiProjects: AiProject[];
  clips: AnimationClip[];
  settings: Settings;
}

export const DEMO_PASSWORD = "demo1234";

export const DEFAULT_DISCLAIMER =
  "Las pausas activas son orientativas. Si sentís dolor, detené el ejercicio y consultá a un profesional de la salud.";

export function buildDemoStore(): DemoStore {
  const today = todayAR();
  const now = Date.now();
  const daysAgo = (n: number) => new Date(now - n * 86_400_000).toISOString();

  const plans: Plan[] = [
    {
      id: "plan-empresa",
      audience: "empresa",
      name: "Empresas",
      level: null,
      priceArs: 60000,
      description: "Todo el catálogo para tu equipo, con cápsulas nuevas cada semana.",
      features: [
        "Un usuario para toda la empresa",
        "10 cápsulas nuevas por semana",
        "Tu logo en el portal",
        "Reporte mensual de pausas",
      ],
      active: true,
      sortOrder: 1,
    },
    {
      id: "plan-inicial",
      audience: "particular",
      name: "Particular · Inicial",
      level: "inicial",
      priceArs: 10000,
      description: "Para empezar a moverte de a poco.",
      features: ["Cápsulas de nivel inicial", "Acceso desde el celular o la compu"],
      active: false,
      sortOrder: 2,
    },
    {
      id: "plan-intermedio",
      audience: "particular",
      name: "Particular · Intermedio",
      level: "intermedio",
      priceArs: 14000,
      description: "Para quienes ya se mueven y quieren sumar intensidad.",
      features: ["Cápsulas de nivel inicial e intermedio", "Novedades cada semana", "Acceso desde el celular o la compu"],
      active: true,
      sortOrder: 3,
    },
    {
      id: "plan-avanzado",
      audience: "particular",
      name: "Particular · Avanzado",
      level: "avanzado",
      priceArs: 18000,
      description: "El pack completo, con las rutinas más desafiantes.",
      features: ["Todas las cápsulas, de todos los niveles", "Novedades cada semana", "Acceso desde el celular o la compu"],
      active: true,
      sortOrder: 4,
    },
  ];

  const company = (c: Partial<Company> & Pick<Company, "id" | "name" | "kind">): Company => ({
    contactName: "",
    phone: "",
    planId: c.kind === "empresa" ? "plan-empresa" : null,
    level: null,
    logoPath: null,
    accessStart: null,
    accessEnd: null,
    createdAt: daysAgo(120),
    ...c,
  });

  const companies: Company[] = [
    company({
      id: "c-rios",
      kind: "empresa",
      name: "Estudio Contable Ríos",
      contactName: "Marcela Ríos",
      phone: "5491155550001",
      accessStart: addDays(today, -73),
      accessEnd: addDays(today, 18),
    }),
    company({
      id: "c-andina",
      kind: "empresa",
      name: "Logística Andina",
      contactName: "Pablo Herrera",
      phone: "5491155550002",
      accessStart: addDays(today, -80),
      accessEnd: addDays(today, 9),
    }),
    company({
      id: "c-bruma",
      kind: "empresa",
      name: "Café Bruma S.A.",
      contactName: "Sofía Lagos",
      phone: "5491155550003",
      accessStart: addDays(today, -95),
      accessEnd: addDays(today, -5),
    }),
    company({
      id: "p-lucia",
      kind: "particular",
      name: "Lucía Fernández",
      contactName: "Lucía Fernández",
      phone: "5491155550004",
      planId: "plan-intermedio",
      level: "intermedio",
      accessStart: addDays(today, -40),
      accessEnd: addDays(today, 21),
      createdAt: daysAgo(40),
    }),
    company({
      id: "p-martin",
      kind: "particular",
      name: "Martín Sosa",
      contactName: "Martín Sosa",
      phone: "5491155550005",
      planId: "plan-avanzado",
      level: "avanzado",
      createdAt: daysAgo(1),
    }),
  ];

  const users: DemoUser[] = [
    { userId: "u-profe", email: "profe@demo.com", password: DEMO_PASSWORD, role: "admin", companyId: null },
    { userId: "u-rios", email: "equipo@estudiorios.com", password: DEMO_PASSWORD, role: "company", companyId: "c-rios" },
    { userId: "u-andina", email: "rrhh@logisticaandina.com", password: DEMO_PASSWORD, role: "company", companyId: "c-andina" },
    { userId: "u-bruma", email: "oficina@cafebruma.com", password: DEMO_PASSWORD, role: "company", companyId: "c-bruma" },
    { userId: "u-lucia", email: "lucia@demo.com", password: DEMO_PASSWORD, role: "company", companyId: "p-lucia" },
    { userId: "u-martin", email: "martin@demo.com", password: DEMO_PASSWORD, role: "company", companyId: "p-martin" },
  ];

  const base = (
    id: string,
    publishedDaysAgo: number,
    data: Pick<Capsule, "title" | "category" | "durationMinutes" | "description" | "steps"> & Partial<Capsule>,
  ): Capsule => ({
    id,
    level: null,
    audience: "todos",
    videoPath: SAMPLE_VIDEO,
    aiProjectId: null,
    thumbnailPath: null,
    publishAt: daysAgo(publishedDaysAgo),
    createdAt: daysAgo(Math.max(publishedDaysAgo, 0) + 2),
    ...data,
  });

  const capsules: Capsule[] = [
    base("k1", 60, {
      title: "Cuello liviano en 2 minutos",
      category: "cuello-hombros",
      level: "inicial",
      durationMinutes: 2,
      description: "Para soltar la tensión que se acumula en el cuello después de horas mirando la pantalla.",
      steps: [
        "Sentate derecho, con los pies apoyados en el piso.",
        "Llevá la oreja derecha hacia el hombro, sin subir el hombro. Respirá 3 veces.",
        "Repetí del lado izquierdo.",
        "Bajá el mentón hacia el pecho y quedate 3 respiraciones.",
        "Hacé 5 círculos lentos con los hombros hacia atrás.",
      ],
    }),
    base("k2", 55, {
      title: "Hombros fuera de las orejas",
      category: "cuello-hombros",
      level: "inicial",
      durationMinutes: 2,
      description: "Movilidad de hombros para cuando sentís que estás todo el día encogido frente a la compu.",
      steps: [
        "Subí los hombros hacia las orejas inhalando.",
        "Soltalos de golpe al exhalar. Repetí 5 veces.",
        "Entrelazá las manos detrás de la espalda y abrí el pecho.",
        "Cruzá un brazo por delante del cuerpo y sostenelo con el otro 20 segundos.",
        "Cambiá de lado.",
      ],
    }),
    base("k3", 50, {
      title: "Espalda despierta en la silla",
      category: "espalda",
      level: "inicial",
      durationMinutes: 2,
      description: "Una secuencia corta para mover la columna sin levantarte del escritorio.",
      steps: [
        "Sentate en el borde de la silla.",
        "Inhalá arqueando la espalda y mirando apenas hacia arriba.",
        "Exhalá redondeando la espalda y llevando el ombligo hacia adentro. Repetí 6 veces.",
        "Girá el tronco hacia la derecha apoyando la mano en el respaldo. 3 respiraciones.",
        "Repetí hacia la izquierda.",
      ],
    }),
    base("k4", 44, {
      title: "Rotaciones para la zona lumbar",
      category: "espalda",
      level: "intermedio",
      durationMinutes: 2,
      description: "Para aliviar la zona baja de la espalda cuando pasás mucho tiempo sentado.",
      steps: [
        "Parate con los pies al ancho de la cadera.",
        "Manos en la cintura, hacé círculos lentos con la cadera. 5 por lado.",
        "Llevá las manos a la zona lumbar y extendé suavemente hacia atrás.",
        "Flexioná el tronco hacia adelante con las rodillas sueltas y dejá colgar los brazos.",
        "Subí despacio, vértebra por vértebra.",
      ],
    }),
    base("k5", 40, {
      title: "Bombeo de tobillos",
      category: "piernas",
      level: "inicial",
      durationMinutes: 2,
      description: "Activa la circulación de las piernas. Ideal si notás pesadez al final del día.",
      steps: [
        "Sentado, estirá una pierna hacia adelante.",
        "Llevá la punta del pie hacia vos y después hacia adelante. 15 veces.",
        "Hacé 10 círculos con el tobillo para cada lado.",
        "Cambiá de pierna.",
      ],
    }),
    base("k6", 33, {
      title: "Levantate y caminá: retorno venoso",
      category: "piernas",
      level: "intermedio",
      durationMinutes: 2,
      description: "Una pausa de pie para activar las piernas y volver con más energía.",
      steps: [
        "Parate al lado de la silla.",
        "Subí y bajá en puntas de pie 20 veces, apoyándote si hace falta.",
        "Marchá en el lugar levantando las rodillas durante 1 minuto.",
        "Hacé 10 sentadillas cortas usando la silla de referencia.",
        "Terminá caminando un minuto por la oficina.",
      ],
    }),
    base("k7", 26, {
      title: "Manos que teclean",
      category: "manos",
      level: "inicial",
      durationMinutes: 2,
      description: "Estiramientos de manos y muñecas para quienes usan mucho el teclado y el mouse.",
      steps: [
        "Estirá un brazo con la palma hacia arriba y llevá los dedos hacia abajo con la otra mano. 20 segundos.",
        "Ahora con la palma hacia abajo. 20 segundos.",
        "Abrí y cerrá las manos con fuerza 10 veces.",
        "Hacé círculos con las muñecas para ambos lados.",
        "Cambiá de brazo.",
      ],
    }),
    base("k8", 20, {
      title: "Respiración y hombros sueltos",
      category: "cuello-hombros",
      level: "inicial",
      durationMinutes: 2,
      description: "Una pausa para bajar un cambio entre reuniones, soltando hombros con la respiración.",
      steps: [
        "Sentate cómodo y apoyá las manos sobre las piernas.",
        "Inhalá por la nariz contando 4 mientras subís los hombros.",
        "Exhalá por la boca contando 6 y dejalos caer.",
        "Repetí 6 veces. Notá cómo se afloja el cuerpo.",
      ],
    }),
    base("k9", 12, {
      title: "Plancha en el escritorio",
      category: "espalda",
      level: "avanzado",
      durationMinutes: 2,
      description: "Fortalecé la zona media usando el escritorio como apoyo.",
      steps: [
        "Apoyá las manos en el borde del escritorio, firme y sin ruedas.",
        "Llevá los pies hacia atrás hasta quedar en línea recta.",
        "Sostené 20 segundos activando el abdomen.",
        "Descansá 10 segundos y repetí 3 veces.",
      ],
    }),
    base("k10", 9, {
      title: "Sentadilla con silla",
      category: "piernas",
      level: "avanzado",
      durationMinutes: 2,
      description: "Piernas fuertes sin salir de la oficina.",
      steps: [
        "Parate delante de la silla con los pies al ancho de la cadera.",
        "Bajá como si fueras a sentarte, tocá apenas el asiento y subí.",
        "Hacé 3 series de 10, con 20 segundos de pausa.",
      ],
    }),
    base("k11", 5, {
      title: "Muñecas a prueba de mouse",
      category: "manos",
      level: "intermedio",
      durationMinutes: 2,
      description: "Movilidad y fuerza suave para las muñecas.",
      steps: [
        "Apoyá los antebrazos en el escritorio con las manos en el aire.",
        "Subí y bajá las manos 15 veces.",
        "Girá las palmas hacia arriba y hacia abajo 15 veces.",
        "Cerrá el puño apretando suave 5 segundos y soltá. 5 veces.",
      ],
    }),
    base("k12", 2, {
      title: "Cuello y mirada lejos",
      category: "cuello-hombros",
      level: "inicial",
      durationMinutes: 2,
      description: "Descansá la vista y el cuello a la vez.",
      steps: [
        "Mirá un punto lejano por la ventana durante 20 segundos.",
        "Girá la cabeza lentamente a la derecha y a la izquierda, 5 veces.",
        "Cerrá los ojos y respirá 3 veces profundo.",
      ],
    }),
    base("k13", 1, {
      title: "Pausa express para equipos",
      category: "espalda",
      audience: "empresas",
      durationMinutes: 2,
      description: "Para hacer todos juntos antes de una reunión.",
      steps: [
        "Todos de pie, separados un brazo.",
        "Estiren los brazos hacia arriba y crezcan 3 respiraciones.",
        "Inclinen el tronco a cada lado 3 veces.",
        "Sacudan brazos y piernas 20 segundos. ¡Listo!",
      ],
    }),
    // Programadas: todavía no se ven en el portal.
    base("k14", -2, {
      title: "Cadera libre",
      category: "piernas",
      level: "intermedio",
      durationMinutes: 2,
      description: "Movilidad de cadera para después de muchas horas sentado.",
      steps: ["Parate de costado a la silla.", "Balanceá una pierna adelante y atrás 10 veces.", "Cambiá de lado."],
    }),
    base("k15", -5, {
      title: "Dedos ágiles",
      category: "manos",
      level: "inicial",
      durationMinutes: 2,
      description: "Para despertar las manos antes de escribir.",
      steps: ["Tocá cada dedo con el pulgar, ida y vuelta.", "Abrí bien las manos 5 veces.", "Sacudilas 10 segundos."],
    }),
  ];

  // Pagos: historial mensual de cada cliente activo.
  const payments: Payment[] = [];
  const pay = (companyId: string, planId: string, amountArs: number, ago: number, provider: Payment["provider"] = "nave") =>
    payments.push({
      id: `pay-${payments.length + 1}`,
      companyId,
      planId,
      amountArs,
      months: 1,
      status: "aprobado",
      provider,
      providerRef: provider === "nave" ? `NV-${1000 + payments.length}` : null,
      note: provider === "manual" ? "Transferencia" : "",
      createdAt: daysAgo(ago),
      paidAt: daysAgo(ago),
    });
  pay("c-rios", "plan-empresa", 60000, 73, "manual");
  pay("c-rios", "plan-empresa", 60000, 43);
  pay("c-rios", "plan-empresa", 60000, 12);
  pay("c-andina", "plan-empresa", 60000, 80, "manual");
  pay("c-andina", "plan-empresa", 60000, 51);
  pay("c-andina", "plan-empresa", 60000, 21);
  pay("c-bruma", "plan-empresa", 60000, 95, "manual");
  pay("c-bruma", "plan-empresa", 60000, 65, "manual");
  pay("c-bruma", "plan-empresa", 60000, 35, "manual");
  pay("p-lucia", "plan-intermedio", 14000, 40);
  pay("p-lucia", "plan-intermedio", 14000, 9);
  payments.push({
    id: `pay-${payments.length + 1}`,
    companyId: "p-martin",
    planId: "plan-avanzado",
    amountArs: 18000,
    months: 1,
    status: "rechazado",
    provider: "nave",
    providerRef: "NV-2001",
    note: "",
    createdAt: daysAgo(1),
    paidAt: null,
  });

  // Pausas hechas en las últimas semanas (para los reportes).
  const views: DemoStore["views"] = [];
  const seen = (userId: string, companyId: string, capsuleIds: string[], everyDays: number, fromDaysAgo: number, toDaysAgo = 0) => {
    let i = 0;
    for (let d = fromDaysAgo; d >= toDaysAgo; d -= everyDays) {
      const capsuleId = capsuleIds[i++ % capsuleIds.length];
      views.push({ userId, companyId, capsuleId, viewedAt: new Date(now - d * 86_400_000 - (i % 5) * 3_600_000).toISOString() });
    }
  };
  seen("u-rios", "c-rios", ["k1", "k3", "k5", "k2", "k7", "k8", "k6", "k12"], 1, 56);
  seen("u-rios", "c-rios", ["k8", "k1", "k13"], 2, 20);
  seen("u-andina", "c-andina", ["k1", "k5", "k6", "k3"], 3, 60);
  seen("u-bruma", "c-bruma", ["k1", "k2"], 7, 90, 6);
  seen("u-lucia", "p-lucia", ["k4", "k6", "k11", "k3"], 2, 38);

  const requests: ServiceRequest[] = [
    {
      id: "r-1",
      companyId: "c-rios",
      service: "mindfulness",
      name: "Marcela Ríos",
      organization: "Estudio Contable Ríos",
      email: "equipo@estudiorios.com",
      phone: "5491155550001",
      days: 4,
      preferredDate: addDays(today, 20),
      message: "Somos 12 personas. Nos gustaría los viernes a la mañana.",
      status: "nuevo",
      createdAt: daysAgo(1),
    },
    {
      id: "r-2",
      companyId: null,
      service: "pausas-presenciales",
      name: "Diego Paz",
      organization: "Clínica del Sur",
      email: "dpaz@clinicadelsur.com",
      phone: "5491155550099",
      days: 1,
      preferredDate: null,
      message: "Queremos probar una jornada para el área administrativa.",
      status: "contactado",
      createdAt: daysAgo(6),
    },
  ];

  const clips: AnimationClip[] = [
    {
      id: "clip-saludo",
      label: "La profe saluda a cámara",
      prompt: "The cartoon fitness teacher smiles and waves at the camera, friendly, gentle motion",
      videoPath: SAMPLE_VIDEO,
      status: "listo",
      requestId: null,
      error: null,
      createdAt: daysAgo(30),
    },
    {
      id: "clip-cuello",
      label: "Estira el cuello hacia un costado",
      prompt: "The cartoon fitness teacher slowly tilts her head to the right shoulder, calm stretching",
      videoPath: SAMPLE_VIDEO,
      status: "listo",
      requestId: null,
      error: null,
      createdAt: daysAgo(30),
    },
    {
      id: "clip-respira",
      label: "Respira profundo con los ojos cerrados",
      prompt: "The cartoon fitness teacher breathes in deeply, shoulders rise and relax, eyes closed",
      videoPath: SAMPLE_VIDEO,
      status: "listo",
      requestId: null,
      error: null,
      createdAt: daysAgo(30),
    },
  ];

  return {
    companies,
    users,
    capsules,
    plans,
    payments,
    views,
    requests,
    aiProjects: [],
    clips,
    settings: {
      whatsappNumber: "5491100000000",
      salesOpenFrom: today,
      promoEnabled: true,
      promoTitle: "¡Felices fiestas! 🎄",
      promoText:
        "Gracias por moverte conmigo este año. Desde enero de 2027 podés contratar las pausas activas online, para tu empresa o para vos.",
      promoVideo: "",
      disclaimer: DEFAULT_DISCLAIMER,
      voiceId: "",
      characterImage: "",
    },
  };
}

