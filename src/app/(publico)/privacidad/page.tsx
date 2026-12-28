import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Privacidad · Pausas Activas Profe Veru" };

export default function PrivacidadPage() {
  return (
    <LegalPage title="Política de privacidad">
      <p>[Titular, CUIT] es responsable de los datos que nos das al usar profeveru.com, según la Ley 25.326 de Protección de Datos Personales.</p>
      <h2>Qué datos guardamos</h2>
      <p>Nombre, email, teléfono, nombre de la empresa y su logo; los pagos (monto, fecha y estado, sin los datos de la tarjeta, que procesa Nave); y qué cápsulas se hicieron y cuándo, para armar los reportes de uso. En las cuentas de empresa no identificamos a cada empleado.</p>
      <h2>Para qué</h2>
      <p>Para darte acceso, cobrar la suscripción, avisarte de vencimientos, mostrarte tu progreso y mejorar el contenido. No vendemos ni compartimos tus datos con fines publicitarios.</p>
      <h2>Con quién</h2>
      <p>Con los proveedores que hacen funcionar el servicio: Supabase (base de datos y archivos), Vercel (alojamiento) y Nave · Banco Galicia (pagos).</p>
      <h2>Tus derechos</h2>
      <p>Podés pedir acceso, corrección o eliminación de tus datos escribiendo a [email]. La Agencia de Acceso a la Información Pública es el órgano de control de la Ley 25.326.</p>
    </LegalPage>
  );
}
