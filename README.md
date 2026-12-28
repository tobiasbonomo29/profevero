# Pausas Activas · Profe Veru

Plataforma de pausas activas en video de Profe Veru (profeveru.com). Incluye:

- **Web pública:** planes, alta y pago online, pedidos de servicios presenciales (mindfulness y pausas en la oficina por packs de días) y un banner de portada (por ejemplo, el saludo de fiestas).
- **Portal del cliente:** empresas (un usuario por empresa, con su logo) y particulares (por nivel). Incluye cápsulas, búsqueda, filtros, uso del mes, pagos y renovación.
- **Panel de la profe** (pensado para el celular): clientes, cápsulas programadas (meta: 10 por semana), pagos, pedidos, planes y ajustes.
- **Estudio IA:** videos animados con la caricatura, la voz clonada de la profe, subtítulos y música suave de fondo.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind 4 · Supabase (Auth, Postgres, Storage, RLS) · Vercel · Nave (Banco Galicia) · Claude · ElevenLabs · fal.ai.

## Probarlo ya (modo demo)

```bash
npm install
npm run dev
```

Sin variables de Supabase, la app arranca en **modo demo**: los datos viven en memoria y se reinician al reiniciar el servidor. Abajo aparece una barra **DEMO** para cambiar de usuario. La contraseña de todos es `demo1234`.

| Usuario | Caso |
|---|---|
| profe@demo.com | Panel de la profe |
| equipo@estudiorios.com | Empresa con acceso activo |
| rrhh@logisticaandina.com | Empresa por vencer (aviso) |
| oficina@cafebruma.com | Empresa vencida (bloqueada) |
| lucia@demo.com | Particular, nivel intermedio |
| martin@demo.com | Particular que todavía no pagó |

El pago online usa un checkout simulado (“Simular pago aprobado / rechazado”).

Cada integración es opcional. Si falta su clave, esa parte funciona en modo prueba:

| Falta | Qué pasa |
|---|---|
| Nave | En la demo, checkout simulado. En producción, la web invita a pagar por WhatsApp o transferencia y la profe carga el pago a mano. |
| `ANTHROPIC_API_KEY` | El guion sale de una plantilla con la descripción y los pasos. |
| `ELEVENLABS_API_KEY` | La vista previa usa la voz del navegador, con tiempos estimados. No hay música. |
| `FAL_KEY` | Las animaciones son clips de ejemplo. |

## Conectar Supabase

1. Creá un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, corré [`supabase/migrations/20261228000000_producto.sql`](supabase/migrations/20261228000000_producto.sql). Crea las tablas, las funciones de acceso, las políticas RLS y los buckets (`videos` privado, `thumbnails` y `logos` públicos).
3. (Opcional) Corré [`supabase/seed.sql`](supabase/seed.sql) para cargar los planes y las cápsulas de ejemplo.
4. Creá el usuario de la profe en **Authentication → Users → Add user** (marcá *Auto confirm*) y dale el rol admin:
   ```sql
   insert into public.profiles (user_id, role, email)
   select id, 'admin', email from auth.users where email = 'veru@profeveru.com';
   ```
5. En **Authentication → Sign In / Providers**, desactivá *Allow new users to sign up*. Las altas pasan por el servidor (formulario de “Contratar” o panel de la profe), nunca por el navegador.
6. En **Authentication → URL Configuration**, poné `https://profeveru.com` como Site URL y agregá `https://profeveru.com/auth/confirmar` a las Redirect URLs (para “olvidé mi contraseña”).
7. Copiá `.env.example` a `.env.local` y completalo.
8. Si los videos pesan más de 50 MB, subí el límite en **Storage → Settings**.

## Deploy en Vercel

Importá el repo, cargá las variables de `.env.example` y apuntá el dominio `profeveru.com`. Las claves sin prefijo `NEXT_PUBLIC_` nunca llegan al navegador. El editor del Estudio IA declara `maxDuration = 300` para dar tiempo a grabar la voz y la música.

## Cobros con Nave (Banco Galicia)

[`src/lib/payments/nave.ts`](src/lib/payments/nave.ts) implementa el flujo de Nave:

1. Pide un token OAuth2 con *client credentials*.
2. Crea la intención de pago y manda al cliente al checkout de Nave.
3. Al volver, o cuando llega el aviso de Nave, se **consulta el estado a la API** y recién ahí se aprueba.

El aviso solo dispara esa consulta, así que no se puede falsificar un pago. La aprobación es idempotente: un pago se aprueba una sola vez y extiende el acceso los meses pagados.

Las URLs y los nombres exactos de los campos los confirma Nave al dar el alta. Están en variables de entorno y en una sola función (`createCheckout`), así que se ajustan sin tocar el resto.

- URL de aviso (webhook): `https://profeveru.com/api/pagos/webhook/nave`
- Hasta la fecha de **“Se puede contratar online desde”** (en Ajustes), la web muestra los planes pero invita a escribir por WhatsApp.

## Estudio IA

Flujo: **guion → voz → animaciones → música → publicar**.

| Paso | Herramienta | Detalle |
|---|---|---|
| Guion | Claude Opus 5.6 | Escribe unos 2 minutos en voseo a partir de la cápsula (o de una idea libre) y sugiere qué animación va en cada escena. Se edita a mano. |
| Voz | ElevenLabs (voz clonada) | La profe sube 1–2 minutos de audio con su consentimiento. La síntesis devuelve los tiempos de cada letra, que se usan para los subtítulos y el corte de escenas. |
| Animación | fal.ai (Kling, image-to-video) | Anima la caricatura en clips de 5 s que quedan en una **biblioteca reutilizable**. |
| Música | ElevenLabs Music | Instrumental suave, a volumen bajo (regulable). |

El video no se renderiza a MP4. El reproductor ([`ScenePlayer`](src/components/ScenePlayer.tsx)) sincroniza en vivo la voz, la animación de cada escena en loop, la música y los subtítulos (que se pueden apagar). Así, cambiar una palabra solo cuesta regrabar la voz.

Costos aproximados por video de 2 minutos:

| Concepto | Costo |
|---|---|
| Guion | Centavos de dólar. |
| Voz | Según el plan de ElevenLabs (unos 2.000 caracteres). |
| Música | Según el plan de ElevenLabs. |
| Animación nueva | Unos USD 0,35 cada una. Los clips de la biblioteca no se vuelven a pagar. |

Nada se genera solo: cada generación la dispara la profe con un botón.

> Claude Opus 5.6 requiere retención de datos de 30 días en la cuenta de Anthropic. Están activados los *fallbacks* del lado del servidor por si el modelo rechaza un pedido.

## Cómo se controla el acceso

Un cliente ve una cápsula solo si se cumplen las cuatro condiciones:

- Tiene el acceso vigente (fechas en hora de Argentina).
- La cápsula ya está publicada (`publish_at`).
- La cápsula es para su tipo de cliente.
- En particulares, el nivel de la cápsula es igual o menor que el de su plan.

La regla está escrita dos veces, en espejo: en TypeScript ([`src/lib/access.ts`](src/lib/access.ts)) y en SQL (`can_view_capsule`). Se aplica en tres capas:

1. **Servidor:** antes de leer la cápsula o firmar un link, se verifica el vencimiento.
2. **Postgres RLS:** las tablas solo devuelven lo permitido, aunque se llame a la API de Supabase directamente.
3. **Storage RLS:** el bucket `videos` es privado. Los links firmados duran 60 minutos y la voz y la música del Estudio IA siguen la misma regla.

## Estructura

```
src/app/(publico)/     Web: portada, contratar, pago, legales, recuperar clave
src/app/(cliente)/     Portal: pausas, reproductor, mi cuenta
src/app/profe/         Panel: inicio, clientes, cápsulas, estudio, pagos, pedidos, planes, ajustes
src/app/api/           Webhook de pagos y medios de la demo
src/lib/repo/          Datos: interfaz + demo en memoria + Supabase
src/lib/payments/      Pasarela: Nave, simulador demo
src/lib/ai/            Estudio IA: guion, voz, música, animación, tiempos/subtítulos
src/lib/media.ts       Storage y links firmados (punto único para pasar a Bunny Stream)
supabase/              Migración y datos de ejemplo
```

## Notas

- **Áreas:** hoy es un usuario por empresa. Si una empresa quiere separar áreas, se carga cada área como un cliente aparte.
- **Mindfulness y meditación:** son solo presenciales. Se piden desde la web y se gestionan en **Pedidos**.
- **Legales:** los términos y la privacidad son borradores. Revisarlos con un profesional antes del lanzamiento.
