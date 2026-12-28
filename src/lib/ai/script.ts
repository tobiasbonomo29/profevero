import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

/*
 * Guion con IA (Claude). Escribe lo que dice la profe, escena por escena, en
 * castellano rioplatense y con el tono de la profe. Sin credenciales de
 * Anthropic se arma un guion con plantilla a partir de los pasos.
 */

const MODEL = "claude-opus-5-6";

export function scriptAiAvailable(): boolean {
  return !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

const ScriptSchema = z.object({
  scenes: z.array(
    z.object({
      text: z.string(),
      clip: z.string(),
    }),
  ),
});

export interface ScriptInput {
  title: string;
  description: string;
  steps: string[];
  durationMinutes: number;
  clips: { id: string; label: string }[];
}

export interface DraftScene {
  text: string;
  /** Id de un clip existente o descripción de una animación nueva. */
  clip: string;
}

const SYSTEM = `Escribís los guiones de las cápsulas de pausas activas de la Profe Veru, profesora de educación física argentina.
La profe habla en castellano rioplatense, con voseo ("sentate", "respirá", "llevá"), cálida, simple y alentadora, como a un grupo de oficina.
Cada escena es lo que la profe dice mientras se ve una animación de su caricatura.
Reglas:
- Primera escena: saludo breve y para qué sirve la pausa. Última escena: cierre y felicitación corta.
- Una escena por paso del ejercicio, con indicaciones claras y seguras; incluí cuántas repeticiones o respiraciones.
- Sin consejos médicos ni promesas de salud. Si algo duele, se frena.
- Frases cortas, fáciles de leer como subtítulo. Sin emojis ni acotaciones entre paréntesis.
- La duración total hablada tiene que entrar en el tiempo indicado (unas 140 palabras por minuto, dejando pausas para hacer el ejercicio).
- En "clip": si alguna animación de la biblioteca sirve, poné exactamente su id. Si no, describí en inglés, en una oración, la animación nueva que hace falta (por ejemplo: "The cartoon teacher slowly rolls her shoulders backwards").`;

export async function writeScript(input: ScriptInput): Promise<DraftScene[]> {
  if (!scriptAiAvailable()) return templateScript(input);
  const client = new Anthropic();
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(ScriptSchema) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          `Cápsula: ${input.title}`,
          `Para qué sirve: ${input.description}`,
          `Duración objetivo: ${input.durationMinutes} minutos`,
          `Pasos:\n${input.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
          `Biblioteca de animaciones disponibles:\n${input.clips.map((c) => `- ${c.id}: ${c.label}`).join("\n") || "(vacía)"}`,
        ].join("\n\n"),
      },
    ],
  });
  if (response.stop_reason !== "end_turn" || !response.parsed_output) {
    throw new Error("La IA no pudo escribir el guion esta vez. Probá de nuevo o escribilo a mano.");
  }
  return response.parsed_output.scenes.filter((s) => s.text.trim());
}

/** Guion de plantilla (sin IA): saludo + un paso por escena + cierre. */
export function templateScript(input: ScriptInput): DraftScene[] {
  const pick = (needle: RegExp, fallback: string) => input.clips.find((c) => needle.test(c.label))?.id ?? fallback;
  return [
    {
      text: `¡Hola! Soy la Profe Veru. Hoy hacemos "${input.title}". ${input.description}`,
      clip: pick(/salud/i, "The cartoon teacher smiles and waves at the camera"),
    },
    ...input.steps.map((step) => ({ text: step, clip: input.clips[0]?.id ?? "The cartoon teacher demonstrates a gentle stretch" })),
    { text: "¡Muy bien! Listo por hoy. Volvé a tu tarea con más energía. ¡Nos vemos en la próxima pausa!", clip: pick(/salud/i, "The cartoon teacher gives a thumbs up") },
  ];
}
