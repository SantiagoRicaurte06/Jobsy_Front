/**
 * Textos legales de Jobsy (pre-asesoria del 2 dic 2026; validar con abogado
 * laboral antes del lanzamiento).
 *
 * Lo que va entre corchetes se llena en EMPRESA y nada mas: todos los textos
 * lo leen de ahi. Al cambiar un texto de fondo, subir su version en VERSIONES:
 * es la que queda en la bitacora como aceptada.
 */
export const EMPRESA = {
  razonSocial: '[RAZÓN SOCIAL] S.A.S.',
  nit: '[NIT]',
  direccion: '[DIRECCIÓN]',
  telefono: '[TELÉFONO]',
  correoSoporte: 'soporte@jobsy.co',
  correoDatos: 'datos@jobsy.co',
  sitio: 'jobsy.co',
  fecha: '[FECHA]',
  /** Vacio mientras no exista la resolucion de MinTrabajo: el parrafo no se muestra. */
  resolucionMinTrabajo: '',
  // Condiciones de compra y politica de datos (Front#79): se llenan con los
  // contratos reales. `npm run verificar:legal` falla mientras quede un corchete.
  mediosPago: '[PSE y tarjeta débito o crédito, además del saldo Jobsy]',
  pasarela: '[NOMBRE DE LA PASARELA]',
  zonaEntrega: '[Yopal y municipios de Casanare]',
  diasEntrega: '[N]',
  proveedorHosting: '[PROVEEDOR, país]',
  proveedorCorreo: '[PROVEEDOR]',
  proveedorPasarela: '[PROVEEDOR]',
  terminoGarantia: '[TÉRMINO, p. ej. 3 meses]',
  paisServidores: '[Estados Unidos]',
};

/** Version vigente de cada documento que se acepta con casilla. */
export const VERSIONES = {
  terminos_usuarios: '1.0',
  tratamiento_datos: '1.0',
  condiciones_compra: '1.0',
  autorizacion_perfil: '1.0',
  referencias_consentidas: '1.0',
  uso_imagen: '1.0',
} as const;

export type DocumentoAceptable = keyof typeof VERSIONES;

export interface AceptacionLegal {
  documento: DocumentoAceptable;
  version: string;
}

/** Arma la lista de aceptaciones con la version vigente de cada documento. */
export function aceptaciones(...docs: DocumentoAceptable[]): AceptacionLegal[] {
  return docs.map((documento) => ({ documento, version: VERSIONES[documento] }));
}

export interface Bloque {
  tipo: 'p' | 'ul' | 'ol' | 'tabla';
  texto?: string;
  items?: string[];
  cabeceras?: string[];
  filas?: string[][];
}

export interface Seccion {
  id: string;
  titulo: string;
  bloques: Bloque[];
}

export interface DocumentoLegal {
  titulo: string;
  version: string;
  etiquetaFecha: string;
  secciones: Seccion[];
}

const p = (texto: string): Bloque => ({ tipo: 'p', texto });
const ul = (...items: string[]): Bloque => ({ tipo: 'ul', items });
const ol = (...items: string[]): Bloque => ({ tipo: 'ol', items });
const tabla = (cabeceras: string[], filas: string[][]): Bloque => ({ tipo: 'tabla', cabeceras, filas });
const sec = (id: string, titulo: string, ...bloques: Bloque[]): Seccion => ({ id, titulo, bloques });

const E = EMPRESA;
const AUTORIZACION = E.resolucionMinTrabajo
  ? ` Agencia privada de gestión y colocación de empleo autorizada por el Ministerio del Trabajo mediante Resolución ${E.resolucionMinTrabajo}, integrante de la Red de Prestadores del Servicio Público de Empleo.`
  : '';

// ---------------------------------------------------------------------------
// 1. Términos de uso del sitio (visitantes sin cuenta)
// ---------------------------------------------------------------------------
const TERMINOS_SITIO: DocumentoLegal = {
  titulo: 'Términos de uso del sitio web',
  version: '1.0',
  etiquetaFecha: 'Última actualización',
  secciones: [
    sec('quienes', '1. Quiénes somos',
      p(`El sitio ${E.sitio} es operado por ${E.razonSocial}, NIT ${E.nit}, con domicilio en Yopal, Casanare, dirección de notificaciones ${E.direccion}, teléfono ${E.telefono} y correo ${E.correoSoporte} ("Jobsy").${AUTORIZACION}`)),
    sec('sin-cuenta', '2. Qué puedes hacer sin cuenta',
      p('Sin registrarte puedes ver la información general de Jobsy, el catálogo de la tienda, las ofertas y los perfiles que sus titulares hayan decidido hacer públicos, y el Centro de Ayuda. Para publicar ofertas, postularte, contactar a otros usuarios o comprar debes crear una cuenta y aceptar los Términos para usuarios registrados.')),
    sec('uso', '3. Uso permitido',
      p('Al navegar te comprometes a:'),
      ul(
        'No copiar, extraer de forma masiva ni automatizada (scraping, robots) perfiles, ofertas o datos de contacto.',
        'No usar los datos de otras personas que veas en el sitio para fines distintos a la contratación de servicios de hogar.',
        'No intentar acceder a zonas restringidas, probar vulnerabilidades sin autorización escrita, ni afectar el funcionamiento del sitio. Estas conductas pueden constituir delitos (Ley 1273 de 2009).',
      )),
    sec('informacion', '4. Información publicada',
      p('La información de ofertas y perfiles la publican los usuarios. Jobsy revisa los perfiles según la sección 3 de los Términos para usuarios registrados, pero no garantiza que todo lo publicado por terceros sea exacto. Los precios de la tienda incluyen los impuestos aplicables y las condiciones de compra se informan antes de pagar.')),
    sec('propiedad', '5. Propiedad intelectual',
      p('La marca Jobsy, el diseño, los textos y el software del sitio son de Jobsy o de sus licenciantes. No puedes usarlos sin autorización escrita, salvo enlazar a la página principal.')),
    sec('datos', '6. Datos personales y cookies',
      p('Si nos escribes o aceptas cookies opcionales, tratamos tus datos según la Política de Tratamiento de Datos Personales y la Política de Cookies.')),
    sec('responsabilidad', '7. Responsabilidad',
      p('Jobsy procura que el sitio esté disponible y seguro, pero puede haber interrupciones por mantenimiento o fallas de terceros. Nada en estos términos limita la responsabilidad de Jobsy por dolo o culpa grave, ni los derechos que te da la Ley 1480 de 2011 como consumidor.')),
    sec('cambios', '8. Cambios',
      p('Si cambiamos estos términos, publicamos la nueva versión con su fecha. Los cambios rigen desde su publicación y no afectan situaciones ya consolidadas.')),
    sec('ley', '9. Ley y reclamos',
      p(`Se rigen por la ley colombiana. Puedes presentar peticiones, quejas o reclamos en ${E.correoSoporte} o en el Centro de Ayuda; recibirás un número de radicado. También puedes acudir a la Superintendencia de Industria y Comercio.`)),
  ],
};

// ---------------------------------------------------------------------------
// 2. Términos y condiciones para usuarios registrados
// ---------------------------------------------------------------------------
const TERMINOS_USUARIOS: DocumentoLegal = {
  titulo: 'Términos y condiciones para usuarios registrados',
  version: VERSIONES.terminos_usuarios,
  etiquetaFecha: 'Última actualización',
  secciones: [
    sec('objeto', '1. Objeto y partes',
      p(`Estos términos regulan la relación entre ${E.razonSocial}, NIT ${E.nit} ("Jobsy"), y quien crea una cuenta ("tú" o el "usuario"). Jobsy es una plataforma que facilita el encuentro entre personas que ofrecen servicios de hogar ("empleados") y personas o familias que los requieren ("empleadores") en Yopal y Casanare, y ofrece además una tienda de insumos.${E.resolucionMinTrabajo ? ` Jobsy presta servicios de gestión y colocación de empleo como agencia privada autorizada por el Ministerio del Trabajo, Resolución ${E.resolucionMinTrabajo}.` : ''}`)),
    sec('cuenta', '2. Requisitos y cuenta',
      ul(
        'Debes ser mayor de 18 años. Los empleados deben cumplir además la edad mínima legal para trabajar en el servicio doméstico; Jobsy no admite perfiles de menores de edad.',
        'Debes dar datos verdaderos, completos y actualizados. Una persona, una cuenta.',
        'Eres responsable de guardar tu contraseña y de lo que se haga con tu cuenta. Puedes activar el doble factor y debes avisarnos de inmediato si sospechas un uso no autorizado.',
        'Si ingresas con Google, Jobsy recibe de Google tu nombre, correo y foto; no recibe tu contraseña.',
      )),
    sec('verificacion', '3. Verificación de perfiles',
      ul(
        'Los empleados suben su documento de identidad y referencias, que Jobsy revisa antes de publicar el perfil. Los empleadores pueden ser verificados con su documento y la dirección del servicio.',
        'La verificación confirma que los documentos parecen auténticos y corresponden a quien los sube. No garantiza el desempeño, la honradez ni la conducta futura de nadie. Cada usuario decide con quién contrata y puede pedir información adicional en la entrevista.',
        'Jobsy no exige ni publica antecedentes penales. Si el empleador los pide, debe ser directamente al candidato y para un fin legítimo; no puede usarlos para discriminar.',
      )),
    sec('ofertas', '4. Ofertas y postulaciones',
      ul(
        'Las ofertas deben describir un trabajo real y lícito, con tarifa, horario y lugar. La dirección exacta del inmueble solo se muestra al empleado contratado; antes se ve solo el barrio o la zona.',
        'Prohibido publicar ofertas que discriminen por raza, sexo, religión, origen, orientación sexual, embarazo, discapacidad u otra razón prohibida, o que ofrezcan menos de lo que la ley exige.',
        'La postulación es gratuita para el empleado. Jobsy no cobra a los empleados por crear su perfil, postularse ni ser contratados.',
      )),
    sec('relacion', '5. La relación de trabajo es entre empleador y empleado',
      ul(
        'El contrato de servicio de hogar se celebra directamente entre empleador y empleado. Jobsy no es empleador, no da órdenes, no paga salarios ni responde por las obligaciones de esa relación.',
        'Aviso al empleador: si contratas a una persona para el trabajo doméstico de forma personal, con horario y bajo tus instrucciones, en Colombia eso es un contrato de trabajo. Debes pagar al menos el salario mínimo (proporcional si es por días), prestaciones sociales, afiliación a seguridad social (salud, pensión, riesgos laborales y caja de compensación), dotación cuando corresponda y respetar la jornada máxima. Las herramientas de Jobsy (días trabajados, tarifa, total) son de apoyo y no reemplazan la nómina ni la planilla de aportes.',
        'Aviso al empleado: tienes derecho a esas mismas garantías. Si un empleador te las niega, puedes acudir al Ministerio del Trabajo.',
      )),
    sec('resenas', '6. Reseñas',
      p('Puedes calificar y comentar a la contraparte después de un servicio contratado en Jobsy. Las reseñas deben ser veraces, referirse a la experiencia y no incluir insultos, datos de salud, vida íntima ni datos de contacto. Jobsy puede retirar reseñas que incumplan esto. La persona calificada puede responder y pedir la revisión de una reseña que considere falsa.')),
    sec('privacidad-usuarios', '7. Privacidad entre usuarios',
      p('Los datos de otros usuarios que conozcas por Jobsy (teléfono, dirección, documentos) solo puedes usarlos para la contratación respectiva. No puedes copiarlos, venderlos, publicarlos ni usarlos para otros fines.')),
    sec('prohibidas', '8. Conductas prohibidas',
      p('Publicar información falsa o de otra persona; acosar, amenazar o discriminar; pedir pagos por adelantado al empleado; ofrecer trabajos ilícitos o contrarios a la dignidad; usar la plataforma para fines distintos a los servicios de hogar o la tienda; crear varias cuentas para evadir una suspensión; extraer datos de forma automatizada; intentar acceder a cuentas o sistemas ajenos.')),
    sec('reportes', '9. Reportes, suspensión y cierre',
      ol(
        'Cualquier usuario puede reportar una conducta desde el Centro de Ayuda.',
        'Jobsy te informa la falta concreta y las pruebas, y te da 5 días hábiles para responder.',
        'Jobsy decide de forma motivada y te comunica la decisión. Puedes pedir su revisión una vez, dentro de los 5 días hábiles siguientes.',
        'Si hay riesgo para la seguridad de otra persona, Jobsy puede suspender la cuenta de forma preventiva mientras decide.',
      )),
    sec('planes', '10. Planes y pagos',
      p('Los planes de pago son para empleadores. Antes de pagar ves el precio total con impuestos, la duración, lo que incluye y cómo cancelar. Las compras en la tienda y el saldo Jobsy se rigen por las Condiciones de compra.')),
    sec('contenido', '11. Propiedad del contenido',
      p('Lo que publicas (fotos, hoja de vida, descripciones) sigue siendo tuyo. Nos das permiso gratuito y no exclusivo para mostrarlo dentro de Jobsy mientras tu cuenta exista y según tus preferencias de privacidad. No lo usaremos en publicidad sin tu autorización expresa.')),
    sec('responsabilidad', '12. Responsabilidad de Jobsy',
      p('Jobsy responde por prestar el servicio de la plataforma con diligencia y por la seguridad de los datos que guarda. No responde por lo que los usuarios acuerden o hagan entre ellos fuera de su control. Nada de esto limita la responsabilidad de Jobsy por dolo o culpa grave, ni tus derechos como consumidor.')),
    sec('registro-actividad', '13. Registro de actividad',
      p('Para tu seguridad y como prueba ante reclamos, Jobsy registra las acciones que haces en la plataforma: fecha y hora, dirección IP, navegador, un identificador del dispositivo generado por el sitio y la operación realizada (por ejemplo, iniciar sesión, postularte, contratar, pagar o aceptar estos términos). No registramos tus contraseñas. Estos registros se tratan según la Política de tratamiento de datos.')),
    sec('cierre', '14. Cierre de cuenta',
      p('Puedes cerrar tu cuenta cuando quieras desde tu perfil. Borramos o anonimizamos tus datos según la Política de Tratamiento, salvo lo que la ley obliga a conservar (por ejemplo, facturas y registros de pago).')),
    sec('cambios', '15. Cambios',
      p('Te avisaremos por correo y al iniciar sesión, con al menos 15 días de anticipación, de cualquier cambio importante. Si no estás de acuerdo, puedes cerrar tu cuenta antes de que rija. Los cambios no afectan contrataciones o compras ya hechas.')),
    sec('ley', '16. Ley, reclamos y contacto',
      p(`Se rigen por la ley colombiana. Peticiones, quejas y reclamos: ${E.correoSoporte}, Centro de Ayuda o ${E.telefono}; respondemos en máximo 15 días hábiles con número de radicado. Puedes acudir a la SIC o al Ministerio del Trabajo según el tema.`)),
  ],
};

// ---------------------------------------------------------------------------
// 3. Condiciones de compra de la tienda, planes y saldo Jobsy
// ---------------------------------------------------------------------------
const CONDICIONES_COMPRA: DocumentoLegal = {
  titulo: 'Condiciones de compra de la tienda Jobsy',
  version: VERSIONES.condiciones_compra,
  etiquetaFecha: 'Última actualización',
  secciones: [
    sec('vendedor', '1. Vendedor',
      p(`${E.razonSocial}, NIT ${E.nit}, ${E.direccion}, Yopal, Casanare, teléfono ${E.telefono}, correo ${E.correoSoporte}.`)),
    sec('productos', '2. Productos y precios',
      p('Cada producto muestra sus características, precio total en pesos colombianos con impuestos incluidos y costo de envío, si lo hay. El precio que ves al confirmar el pedido es el que pagas. Los cupones tienen las condiciones y la vigencia que se indican al publicarlos.')),
    sec('proceso', '3. Proceso de compra',
      p('Antes de pagar ves un resumen con los productos, cantidades, precio total, costo de envío, medio de pago y tiempo de entrega. Al confirmar te enviamos al correo, a más tardar el día siguiente, un acuse con el detalle del pedido. La factura electrónica llega al correo registrado.')),
    sec('pago', '4. Medios de pago',
      p(`${EMPRESA.mediosPago}, procesados por ${EMPRESA.pasarela}. Jobsy no guarda el número completo de tu tarjeta; solo los últimos 4 dígitos y la referencia de la transacción.`)),
    sec('entregas', '5. Entregas',
      p(`Entregamos en ${EMPRESA.zonaEntrega} en máximo ${EMPRESA.diasEntrega} días hábiles. Si no podemos cumplir el plazo te avisamos; si no se entrega en 30 días calendario puedes cancelar y te devolvemos el dinero.`)),
    sec('retracto', '6. Derecho de retracto',
      p('Puedes retractarte de la compra dentro de los 5 días hábiles siguientes a la entrega, sin dar razones, devolviendo el producto en el mismo estado y con su empaque. Los costos de devolución del producto corren por tu cuenta. Te devolvemos el dinero, sin descuentos, en máximo 15 días calendario desde que ejerces el derecho, al mismo medio de pago. No aplica a productos perecederos, de uso personal o higiene una vez abiertos, ni personalizados (art. 47 Ley 1480 de 2011).')),
    sec('garantia', '7. Garantía',
      p(`Todos los productos tienen garantía legal de calidad, idoneidad y seguridad por ${EMPRESA.terminoGarantia} desde la entrega, o la que indique el fabricante si es mayor. Puedes pedirla en el Centro de Ayuda; respondemos en máximo 15 días hábiles.`)),
    sec('reversion', '8. Reversión del pago',
      p('Si pagaste con tarjeta u otro instrumento electrónico y hubo fraude, una operación no solicitada, el producto no llegó o no corresponde a lo pedido, o es defectuoso, puedes pedir la reversión: presenta tu queja a Jobsy y avisa al emisor de tu medio de pago dentro de los 5 días hábiles siguientes a que lo supiste (art. 51 Ley 1480; Decreto 1074 de 2015, art. 2.2.2.51.1 y ss.).')),
    sec('suscripciones', '9. Planes de suscripción',
      p('Antes de pagar ves el precio, la periodicidad, los beneficios y la fecha de cobro. Si el plan se renueva automáticamente, te avisamos por correo al menos 5 días antes de cada cobro y puedes cancelar en cualquier momento desde tu perfil con el mismo número de pasos que usaste para suscribirte. La cancelación rige al final del periodo pagado. Puedes retractarte dentro de los 5 días hábiles siguientes al pago si no has usado los beneficios.')),
    sec('saldo', '10. Saldo Jobsy',
      p('El saldo Jobsy es un medio para pagar compras y planes dentro de Jobsy. Se carga con [devoluciones, cupones o recargas]. No genera intereses, no se puede retirar en efectivo ni transferir a otros usuarios y no es un depósito. Las recargas hechas con tu dinero no vencen; si cierras tu cuenta, te devolvemos el saldo recargado no usado a la cuenta que indiques. El saldo promocional (cupones, regalos) vence en la fecha que se informe al darlo.')),
    sec('reclamos', '11. Reclamos',
      p(`Centro de Ayuda o ${E.correoSoporte}; recibes número de radicado y respuesta en máximo 15 días hábiles. Puedes acudir a la Superintendencia de Industria y Comercio.`)),
  ],
};

// ---------------------------------------------------------------------------
// 4. Política de tratamiento de datos personales
// ---------------------------------------------------------------------------
const POLITICA_DATOS: DocumentoLegal = {
  titulo: 'Política de tratamiento de datos personales',
  version: VERSIONES.tratamiento_datos,
  etiquetaFecha: 'Vigente desde',
  secciones: [
    sec('responsable', '1. Responsable',
      p(`${E.razonSocial}, NIT ${E.nit}, ${E.direccion}, Yopal, Casanare. Correo para datos personales: ${E.correoDatos}. Teléfono: ${E.telefono}. Área que atiende: Soporte y protección de datos.`)),
    sec('datos', '2. Datos que tratamos y para qué',
      tabla(['Titulares', 'Datos', 'Finalidades'], [
        ['Visitantes', 'Dirección IP, tipo de navegador y dispositivo, páginas vistas, almacenamiento local según la Política de Cookies', 'Funcionamiento y seguridad del sitio'],
        ['Todos los usuarios registrados', 'Nombre, correo, teléfono, ciudad, fecha de nacimiento, género, nacionalidad, foto; credenciales (contraseña guardada solo como hash), sesiones, dispositivo, IP, intentos de ingreso; registro de actividad (fecha, hora, IP, navegador, identificador de dispositivo y operación realizada); aceptaciones de documentos legales; preferencias de privacidad y notificaciones', 'Crear y administrar la cuenta; autenticación y prevención de fraude y accesos indebidos; prueba de consentimientos y de las operaciones ante reclamos o procesos judiciales; atención de solicitudes; notificaciones del servicio'],
        ['Empleados', 'Tipo y número de documento, fecha y lugar de expedición, copia del documento, referencias; perfil (experiencia, tarifa, modalidad, zona, calificación); hoja de vida (estudios, experiencia, certificaciones, PDF)', 'Verificar identidad y referencias; mostrar el perfil a empleadores según sus preferencias; gestionar postulaciones y contrataciones'],
        ['Empleadores', 'Documento, dirección exacta y características del inmueble (tipo, tamaño, habitaciones, baños, mascotas, vigilancia), ofertas, tarifas y horarios', 'Publicar ofertas; verificar que el empleador existe; compartir la dirección solo con el empleado contratado'],
        ['Partes de una contratación', 'Mensajes, disponibilidad, fechas, días trabajados, tarifa acordada y total; reseñas', 'Gestionar la contratación, llevar el registro de servicios y mostrar reputación'],
        ['Compradores y pagadores', 'Datos de facturación (nombre, documento, correo, teléfono, dirección); banco, titular, últimos 4 dígitos, referencia; métodos de pago guardados (alias, número y tipo de cuenta)', 'Procesar pagos, facturación electrónica, entregas, garantías, retracto y reclamos; cumplir deberes tributarios y contables'],
        ['Quien presenta reportes', 'Contenido del reporte y adjuntos', 'Atender reportes, investigar conductas y decidir suspensiones'],
      ]),
      p('También usamos los datos para cumplir la ley y atender requerimientos de autoridades, y para defender a Jobsy en reclamaciones. No vendemos datos personales.')),
    sec('sensibles', '3. Datos sensibles y de menores',
      p('No pedimos datos de salud, origen étnico, religión, orientación política o sexual ni biométricos. La foto se usa solo como imagen de perfil, no para reconocimiento facial. Si algún dato sensible llega en un documento o reporte, solo lo usamos para la finalidad del trámite. Responder preguntas sobre datos sensibles es facultativo. No admitimos cuentas de menores de 18 años.')),
    sec('tratamiento', '4. Tratamiento',
      p('Recolectamos, almacenamos, consultamos, usamos, actualizamos, compartimos según esta política y suprimimos los datos. Medidas de seguridad: cifrado en tránsito (HTTPS), contraseñas con hash y salt, control de acceso por roles, registro de accesos que no se puede modificar, copias de seguridad y [cifrado en reposo de documentos de identidad y números de cuenta].')),
    sec('compartimos', '5. Con quién compartimos',
      ul(
        'Otros usuarios, solo lo necesario: el empleador ve el perfil del empleado según sus preferencias; el empleado contratado ve la dirección del servicio.',
        `Encargados que tratan datos por cuenta de Jobsy, con contrato de transmisión: hosting ${EMPRESA.proveedorHosting}, correo ${EMPRESA.proveedorCorreo}, pasarela de pagos ${EMPRESA.proveedorPasarela}, inicio de sesión con Google.`,
        'Autoridades que los pidan en ejercicio de sus funciones, y jueces o autoridades ante quienes Jobsy deba probar una operación o un consentimiento.',
        `Transferencia internacional: algunos proveedores tienen servidores en ${EMPRESA.paisServidores}, país con nivel adecuado de protección según la SIC.`,
      )),
    sec('derechos', '6. Derechos del titular',
      p('Conocer, actualizar y rectificar tus datos; pedir prueba de la autorización; ser informado del uso dado; revocar la autorización o pedir la supresión cuando no haya un deber legal o contractual de conservarlos; acceder gratis a tus datos; y presentar quejas ante la SIC después de agotar el trámite con Jobsy (art. 8 Ley 1581 de 2012). Muchos datos los puedes cambiar tú mismo desde tu perfil.')),
    sec('ejercerlos', '7. Cómo ejercerlos',
      ol(
        `Escribe a ${E.correoDatos} o usa el Centro de Ayuda, con tu nombre, documento, lo que pides y cómo contactarte.`,
        'Consultas: respondemos en máximo 10 días hábiles, prorrogables 5 días hábiles avisándote (art. 14).',
        'Reclamos (corrección, actualización, supresión, revocatoria o incumplimiento): respondemos en máximo 15 días hábiles, prorrogables 8 días hábiles avisándote. Si falta información, te la pedimos en 5 días; si no la envías en 2 meses, se entiende desistido (art. 15).',
        'Si no quedas satisfecho, puedes acudir a la Superintendencia de Industria y Comercio.',
      )),
    sec('conservacion', '8. Conservación',
      p('Los datos de la cuenta se conservan mientras exista. Al cerrarla, los suprimimos o anonimizamos en máximo [30] días, salvo: facturas, pagos y soportes contables (10 años, art. 28 Ley 962 de 2005); registros de contrataciones, reportes, aceptaciones de documentos legales y registro de actividad, mientras puedan servir de prueba en una reclamación [hasta 3 años]. Las reseñas que diste se conservan sin tu nombre.')),
    sec('vigencia', '9. Vigencia',
      p(`Esta política rige desde ${E.fecha}. Las bases de datos estarán vigentes mientras Jobsy desarrolle su objeto social. Los cambios sustanciales se avisan antes de aplicarse y, si cambian las finalidades, pedimos de nuevo tu autorización.`)),
  ],
};

// ---------------------------------------------------------------------------
// 6. Política de cookies (tabla ajustada a lo que guarda Jobsy_Front)
// ---------------------------------------------------------------------------
const POLITICA_COOKIES: DocumentoLegal = {
  titulo: 'Política de cookies',
  version: '1.0',
  etiquetaFecha: 'Última actualización',
  secciones: [
    sec('que-son', '1. Qué son',
      p('Las cookies y tecnologías similares (almacenamiento local, sessionStorage) son pequeños archivos o datos que el sitio guarda en tu navegador para recordar información entre páginas o visitas.')),
    sec('cuales', '2. Cuáles usamos',
      p('Jobsy no usa cookies de analítica ni de publicidad, ni comparte datos de navegación con redes publicitarias. Todo lo que guardamos es necesario para que el sitio funcione y sea seguro:'),
      tabla(['Nombre', 'Tipo', 'Para qué', 'Duración', 'Sin sesión', 'Con sesión'], [
        ['jobsy_session', 'Necesaria, propia (almacenamiento local)', 'Mantener la sesión iniciada y verificar tu identidad en cada solicitud', 'Hasta cerrar sesión o que venza el token', 'No', 'Sí'],
        ['jobsy.dispositivo', 'Necesaria, propia (almacenamiento local)', 'Identificador aleatorio del navegador para seguridad y registro de actividad; no contiene datos tuyos', 'Hasta que borres los datos del sitio', 'Sí', 'Sí'],
        ['jobsy_cart', 'Necesaria, propia (almacenamiento local)', 'Recordar el carrito de la tienda', 'Hasta vaciarlo', 'Sí', 'Sí'],
        ['jobsy.entrega', 'Necesaria, propia (almacenamiento local)', 'Recordar tus datos de entrega, solo si marcas "recordar"', 'Hasta cerrar sesión', 'No', 'Sí'],
        ['jobsy.reportes.vistos', 'Necesaria, propia (almacenamiento local)', 'Saber qué respuestas de soporte ya leíste', 'Hasta que borres los datos del sitio', 'No', 'Sí'],
        ['Google Sign-In', 'Necesaria, de tercero (Google)', 'Iniciar sesión con tu cuenta de Google, solo si eliges esa opción', 'Según Google', 'Solo al usar el botón', 'Solo al usar el botón'],
      ]),
      p('Si en el futuro se agregan cookies de analítica o publicidad, actualizaremos esta tabla y te pediremos aceptación antes de activarlas.')),
    sec('elegir', '3. Cómo elegir',
      p('Puedes borrar o bloquear cookies y almacenamiento local desde tu navegador; si bloqueas los necesarios, no podrás iniciar sesión ni comprar.')),
    sec('datos', '4. Datos personales',
      p('La información que obtenemos así se trata según la Política de tratamiento de datos personales, donde están tus derechos y cómo ejercerlos.')),
  ],
};

/** Documentos publicados, por la clave que usa la ruta. */
export const DOCUMENTOS = {
  sitio: TERMINOS_SITIO,
  terminos: TERMINOS_USUARIOS,
  compra: CONDICIONES_COMPRA,
  privacidad: POLITICA_DATOS,
  cookies: POLITICA_COOKIES,
} satisfies Record<string, DocumentoLegal>;

export type ClaveDocumento = keyof typeof DOCUMENTOS;
