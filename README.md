# Pausas Activas · Profe Veru

Portal donde las empresas acceden a cápsulas de video de pausas activas. Cada empresa ve solo lo que tiene asignado, y solo mientras su acceso esté vigente.

**Stack:** Next.js 16 (App Router) + TypeScript + Tailwind 4 · Supabase (Auth, Postgres, Storage, RLS) · Vercel.

## Probarlo ya (modo demo)

```bash
npm install
npm run dev
```

Sin variables de Supabase, la app arranca en **modo demo**: los datos viven en memoria y se reinician al reiniciar el servidor. Abajo aparece una barra **DEMO** para cambiar de usuario:

| Usuario | Estado |
|---|---|
| equipo@estudiorios.com | Acceso activo (quedan 47 días) |
| rrhh@logisticaandina.com | Por vencer (aviso amarillo) |
| oficina@cafebruma.com | Vencida |
| profe@demo.com | Panel de la profe |

La contraseña de todos es `demo1234`.

## Conectar Supabase

1. Creá un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, corré [`supabase/migrations/20261217000000_init.sql`](supabase/migrations/20261217000000_init.sql). Crea las tablas, las políticas RLS y los buckets.
3. (Opcional) Corré [`supabase/seed.sql`](supabase/seed.sql) para cargar las 8 cápsulas de ejemplo.
4. Creá el usuario de la profe en **Authentication → Users → Add user** (marcá *Auto confirm*). Después dale el rol admin:
   ```sql
   insert into public.profiles (user_id, role, email)
   select id, 'admin', email from auth.users where email = 'veru@tudominio.com';
   ```
5. En **Authentication → Sign In / Providers**, desactivá *Allow new users to sign up*. Las empresas las crea solo la profe desde el panel.
6. Copiá `.env.example` a `.env.local` y completalo.
7. Si los videos pesan más de 50 MB, subí el límite en **Storage → Settings → Upload file size limit**.

## Deploy en Vercel

Importá el repo en Vercel y cargá las tres variables de `.env.example`. `SUPABASE_SERVICE_ROLE_KEY` **no** lleva prefijo `NEXT_PUBLIC_`, así que nunca llega al navegador.

## Cómo se controla el acceso

El vencimiento se controla en tres capas. Cualquiera de ellas alcanza para bloquear a una empresa vencida:

1. **Páginas del servidor**: antes de leer la cápsula o pedir el link del video, se verifica el vencimiento ([`src/app/(empresa)/capsula/[id]/page.tsx`](src/app/(empresa)/capsula/[id]/page.tsx)).
2. **Postgres RLS**: `capsules` y `company_capsules` solo devuelven filas si la cápsula está asignada a la empresa del usuario **y** hoy (hora de Argentina) está entre `access_start` y `access_end`. Esto vale aunque alguien llame a la API de Supabase directamente con su token.
3. **Storage RLS**: el bucket `videos` es privado. Firmar un link exige permiso de lectura sobre el archivo, y ese permiso usa la misma regla de la capa 2. Los links firmados duran 60 minutos.

Los usuarios de empresa se crean en el servidor ([`src/app/profe/actions.ts`](src/app/profe/actions.ts)), con la clave de servicio, y solo después de verificar que quien llama tiene rol admin.

## Estructura

```
src/lib/repo/        Acceso a datos: interfaz + implementación demo + Supabase
src/lib/video/       Capa de video aislada (servidor: links firmados · navegador: subida)
src/lib/dates.ts     Vencimientos, días restantes, "Nueva" (< 14 días)
src/app/(empresa)/   Vista de empresa: inicio y reproductor
src/app/profe/       Panel de la profe: empresas, cápsulas, ajustes
src/proxy.ts         Refresca la sesión y manda al login si no hay sesión
supabase/            Migración (tablas + RLS + storage) y datos de ejemplo
```

### Pasar a Bunny Stream

Todo lo que sabe de videos está en `src/lib/video/`:

- En `server.ts`, cambiá `getPlaybackUrl` para que genere un link firmado de Bunny (token + expires).
- En `upload.ts`, subí el archivo a Bunny (por ejemplo, con TUS).

`video_path` pasa a guardar el ID del video de Bunny. El resto de la app no cambia.

## Notas

- **Áreas:** si una empresa quiere un usuario por área, se carga cada área como una empresa aparte (por ejemplo, “Estudio Ríos · Administración”).
- **Videos por URL:** un video cargado como link externo (`https://…mp4`) se sirve tal cual y no está protegido por links firmados. Para contenido pago, conviene subir el archivo.
- **Links ya entregados:** un link firmado sigue andando hasta 60 minutos después de generado, aunque el acceso venza en ese lapso.
