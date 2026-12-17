import { addDays, todayAR } from "../dates";
import type { Capsule, Company, Role, Settings } from "../types";

// Video de ejemplo de dominio público (CC0). En producción cada cápsula usa su propio video.
const SAMPLE_VIDEO = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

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
  assignments: { companyId: string; capsuleId: string; assignedAt: string }[];
  views: { userId: string; capsuleId: string; viewedAt: string }[];
  settings: Settings;
}

export const DEMO_PASSWORD = "demo1234";

export function buildDemoStore(): DemoStore {
  const today = todayAR();
  const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

  const companies: Company[] = [
    { id: "c-rios", name: "Estudio Contable Ríos", accessStart: addDays(today, -60), accessEnd: addDays(today, 47) },
    { id: "c-andina", name: "Logística Andina", accessStart: addDays(today, -80), accessEnd: addDays(today, 9) },
    { id: "c-bruma", name: "Café Bruma S.A.", accessStart: addDays(today, -95), accessEnd: addDays(today, -5) },
  ];

  const users: DemoUser[] = [
    { userId: "u-profe", email: "profe@demo.com", password: DEMO_PASSWORD, role: "admin", companyId: null },
    { userId: "u-rios", email: "equipo@estudiorios.com", password: DEMO_PASSWORD, role: "company", companyId: "c-rios" },
    { userId: "u-andina", email: "rrhh@logisticaandina.com", password: DEMO_PASSWORD, role: "company", companyId: "c-andina" },
    { userId: "u-bruma", email: "oficina@cafebruma.com", password: DEMO_PASSWORD, role: "company", companyId: "c-bruma" },
  ];

  const base = (id: string, data: Omit<Capsule, "id" | "videoPath" | "thumbnailPath" | "createdAt">): Capsule => ({
    id,
    ...data,
    videoPath: SAMPLE_VIDEO,
    thumbnailPath: null,
    createdAt: daysAgo(90),
  });

  const capsules: Capsule[] = [
    base("k1", {
      title: "Cuello liviano en 3 minutos",
      category: "cuello-hombros",
      durationMinutes: 3,
      description: "Para soltar la tensión que se acumula en el cuello después de horas mirando la pantalla.",
      steps: [
        "Sentate derecho, con los pies apoyados en el piso.",
        "Llevá la oreja derecha hacia el hombro, sin subir el hombro. Respirá 3 veces.",
        "Repetí del lado izquierdo.",
        "Bajá el mentón hacia el pecho y quedate 3 respiraciones.",
        "Hacé 5 círculos lentos con los hombros hacia atrás.",
      ],
    }),
    base("k2", {
      title: "Hombros fuera de las orejas",
      category: "cuello-hombros",
      durationMinutes: 4,
      description: "Movilidad de hombros para cuando sentís que estás todo el día encogido frente a la compu.",
      steps: [
        "Subí los hombros hacia las orejas inhalando.",
        "Soltalos de golpe al exhalar. Repetí 5 veces.",
        "Entrelazá las manos detrás de la espalda y abrí el pecho.",
        "Cruzá un brazo por delante del cuerpo y sostenelo con el otro 20 segundos.",
        "Cambiá de lado.",
      ],
    }),
    base("k3", {
      title: "Espalda despierta en la silla",
      category: "espalda",
      durationMinutes: 5,
      description: "Una secuencia corta para mover la columna sin levantarte del escritorio.",
      steps: [
        "Sentate en el borde de la silla.",
        "Inhalá arqueando la espalda y mirando apenas hacia arriba.",
        "Exhalá redondeando la espalda y llevando el ombligo hacia adentro. Repetí 6 veces.",
        "Girá el tronco hacia la derecha apoyando la mano en el respaldo. 3 respiraciones.",
        "Repetí hacia la izquierda.",
      ],
    }),
    base("k4", {
      title: "Rotaciones para la zona lumbar",
      category: "espalda",
      durationMinutes: 4,
      description: "Para aliviar la zona baja de la espalda cuando pasás mucho tiempo sentado.",
      steps: [
        "Parate con los pies al ancho de la cadera.",
        "Manos en la cintura, hacé círculos lentos con la cadera. 5 por lado.",
        "Llevá las manos a la zona lumbar y extendé suavemente hacia atrás.",
        "Flexioná el tronco hacia adelante con las rodillas sueltas y dejá colgar los brazos.",
        "Subí despacio, vértebra por vértebra.",
      ],
    }),
    base("k5", {
      title: "Bombeo de tobillos",
      category: "piernas",
      durationMinutes: 3,
      description: "Activa la circulación de las piernas. Ideal si notás pesadez al final del día.",
      steps: [
        "Sentado, estirá una pierna hacia adelante.",
        "Llevá la punta del pie hacia vos y después hacia adelante. 15 veces.",
        "Hacé 10 círculos con el tobillo para cada lado.",
        "Cambiá de pierna.",
      ],
    }),
    base("k6", {
      title: "Levantate y caminá: retorno venoso",
      category: "piernas",
      durationMinutes: 5,
      description: "Una pausa de pie para activar las piernas y volver con más energía.",
      steps: [
        "Parate al lado de la silla.",
        "Subí y bajá en puntas de pie 20 veces, apoyándote si hace falta.",
        "Marchá en el lugar levantando las rodillas durante 1 minuto.",
        "Hacé 10 sentadillas cortas usando la silla de referencia.",
        "Terminá caminando un minuto por la oficina.",
      ],
    }),
    base("k7", {
      title: "Manos que teclean",
      category: "manos",
      durationMinutes: 3,
      description: "Estiramientos de manos y muñecas para quienes usan mucho el teclado y el mouse.",
      steps: [
        "Estirá un brazo con la palma hacia arriba y llevá los dedos hacia abajo con la otra mano. 20 segundos.",
        "Ahora con la palma hacia abajo. 20 segundos.",
        "Abrí y cerrá las manos con fuerza 10 veces.",
        "Hacé círculos con las muñecas para ambos lados.",
        "Cambiá de brazo.",
      ],
    }),
    base("k8", {
      title: "Respiración 4-6 para bajar un cambio",
      category: "mindfulness",
      durationMinutes: 4,
      description: "Una pausa para calmar la cabeza entre reuniones o antes de una tarea difícil.",
      steps: [
        "Sentate cómodo y apoyá las manos sobre las piernas.",
        "Cerrá los ojos o bajá la mirada.",
        "Inhalá por la nariz contando 4.",
        "Exhalá por la boca contando 6.",
        "Repetí durante 3 minutos. Notá cómo se afloja el cuerpo.",
      ],
    }),
  ];

  const assign = (companyId: string, ids: string[], recent: string[] = []) =>
    ids.map((capsuleId) => ({
      companyId,
      capsuleId,
      assignedAt: recent.includes(capsuleId) ? daysAgo(3) : daysAgo(50),
    }));

  return {
    companies,
    users,
    capsules,
    assignments: [
      ...assign("c-rios", ["k1", "k2", "k3", "k4", "k5", "k6", "k7", "k8"], ["k7", "k8"]),
      ...assign("c-andina", ["k1", "k3", "k5", "k6", "k7", "k8"], ["k8"]),
      ...assign("c-bruma", ["k1", "k2", "k3", "k7", "k8"]),
    ],
    views: [
      { userId: "u-rios", capsuleId: "k1", viewedAt: daysAgo(10) },
      { userId: "u-rios", capsuleId: "k3", viewedAt: daysAgo(6) },
      { userId: "u-rios", capsuleId: "k5", viewedAt: daysAgo(2) },
      { userId: "u-andina", capsuleId: "k1", viewedAt: daysAgo(20) },
      { userId: "u-bruma", capsuleId: "k1", viewedAt: daysAgo(40) },
      { userId: "u-bruma", capsuleId: "k2", viewedAt: daysAgo(30) },
    ],
    settings: { whatsappNumber: "5491100000000" },
  };
}
