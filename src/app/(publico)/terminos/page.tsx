import { LegalPage } from "@/components/LegalPage";

export const metadata = { title: "Términos y condiciones · Pausas Activas Profe Veru" };

export default function TerminosPage() {
  return (
    <LegalPage title="Términos y condiciones">
      <p>Estos términos regulan el uso de Pausas Activas Profe Veru (profeveru.com), un servicio de [nombre y CUIT del titular].</p>
      <h2>1. El servicio</h2>
      <p>Damos acceso a cápsulas de pausas activas en video mientras la suscripción esté vigente. El catálogo se actualiza periódicamente y puede cambiar.</p>
      <h2>2. Cuentas</h2>
      <p>Las empresas tienen un usuario compartido por su equipo; los particulares, un usuario personal. Cada titular es responsable de cuidar su contraseña y del uso que se haga de su cuenta.</p>
      <h2>3. Suscripción y pagos</h2>
      <p>El servicio se paga por mes adelantado a través de Nave (Banco Galicia) u otros medios que informemos. Cada pago extiende el acceso un mes. Si no se renueva, el acceso se suspende al vencer, sin cargos adicionales. Los precios pueden actualizarse; el cambio rige desde el siguiente pago.</p>
      <h2>4. Cancelación y arrepentimiento</h2>
      <p>Podés dejar de renovar cuando quieras. Tenés derecho a revocar la contratación dentro de los 10 días corridos (Ley 24.240), escribiendo a [email] o desde el “Botón de arrepentimiento”.</p>
      <h2>5. Salud</h2>
      <p>Las pausas activas son orientativas y no reemplazan la consulta médica ni kinesiológica. Si sentís dolor o malestar, detené el ejercicio y consultá a un profesional de la salud.</p>
      <h2>6. Propiedad intelectual</h2>
      <p>Los videos, la caricatura, la voz y los textos son de [titular]. No se pueden descargar, copiar ni compartir fuera de la cuenta contratada. Algunos contenidos se producen con herramientas de inteligencia artificial a partir de la voz y la imagen de la profe, con su autorización.</p>
      <h2>7. Servicios presenciales</h2>
      <p>Los servicios en persona (mindfulness, meditación y pausas en la empresa) se cotizan y coordinan aparte, por packs de días.</p>
      <h2>8. Contacto</h2>
      <p>[email] · WhatsApp [número] · [domicilio].</p>
    </LegalPage>
  );
}
