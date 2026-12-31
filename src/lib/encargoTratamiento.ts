// Contrato de encargado del tratamiento (art. 28 RGPD y art. 33 LOPDGDD) que el cliente acepta en el área de clientes
// antes de usar el apartado Laboral (decisión de Hugo, 2026-12-31). Igual que la aceptación del presupuesto
// (src/lib/aceptacion.ts): se guarda quién, cuándo, desde dónde, la versión y la huella del texto, y un PDF justificante
// con el texto completo (tabla aceptaciones_encargo, endpoint src/pages/api/encargo-tratamiento.ts).
//
// Si cambia el texto, sube VERSION_ENCARGO: el portal volverá a pedir la aceptación a todos (lo aceptado antes queda
// guardado con su versión y su PDF). No cambies el texto sin cambiar la versión: la huella dejaría de coincidir.
//
// La lista de subencargados (cláusula 5) tiene que coincidir con lo que usamos de verdad (procesos/32, sección 5).

export const VERSION_ENCARGO = '2027-01';
export type IdiomaEncargo = 'es' | 'ca' | 'en';

export const ENCARGADO = {
  nombre: 'Hugo Madrid Rodríguez (Asesoría Madal)',
  nif: '23845033J',
  domicilio: 'Av. Madrid, 27, 08028 Barcelona',
  correo: 'contacto@asesoriamadal.es',
};

type Clausula = { titulo: string; texto: string[] };

export interface TextosEncargo {
  titulo: string;
  intro: string;
  partes: string;
  clausulas: Clausula[];
  // Pantalla
  ver: string;
  firmante: string;
  dni: string;
  acepto: string;
  representa: string;
  boton: string;
  enviando: string;
  aceptado: string;
  descargar: string;
  pendienteAdmin: string;
  errorCampos: string;
  errorDni: string;
  errorServidor: string;
  // PDF
  pdfTitulo: string;
  pdfDatos: string;
  pdfCliente: string;
  pdfFirmante: string;
  pdfUsuario: string;
  pdfFecha: string;
  pdfIp: string;
  pdfNav: string;
  pdfId: string;
  pdfVersion: string;
  pdfHuella: string;
  pdfDeclaraciones: string;
  pdfMedio: string;
  pdfTexto: string;
}

const ES: TextosEncargo = {
  titulo: 'Contrato de encargado del tratamiento',
  intro: 'Para llevar tus nóminas y el resto de la gestión laboral tratamos datos de tus trabajadores por cuenta tuya. La ley (art. 28 del RGPD) exige que eso esté por escrito en un contrato. Léelo y acéptalo una sola vez para usar este apartado.',
  partes: `Responsable del tratamiento: el cliente titular de este área de clientes (persona o empresa), identificado con el nombre y el NIF que constan en su ficha. Encargado del tratamiento: ${ENCARGADO.nombre}, NIF ${ENCARGADO.nif}, ${ENCARGADO.domicilio}, ${ENCARGADO.correo} («Asesoría Madal»).`,
  clausulas: [
    { titulo: '1. Objeto', texto: [
      'Asesoría Madal trata por cuenta del cliente los datos personales necesarios para prestarle los servicios contratados: contabilidad, impuestos y, si los contrata, servicios laborales (nóminas, seguros sociales, altas, bajas y variaciones, contratos, certificados y comunicaciones con la Seguridad Social, el SEPE y la Agencia Tributaria).',
      'Este contrato regula ese tratamiento conforme al artículo 28 del Reglamento (UE) 2016/679 (RGPD) y al artículo 33 de la Ley Orgánica 3/2018 (LOPDGDD).',
    ] },
    { titulo: '2. Datos, personas afectadas y operaciones', texto: [
      'Personas afectadas: trabajadores y antiguos trabajadores del cliente, socios y administradores, y clientes y proveedores que sean personas físicas.',
      'Datos: identificativos y de contacto (nombre, DNI o NIE, número de la Seguridad Social, domicilio, teléfono, correo); laborales (contrato, categoría, jornada, salario, cuenta bancaria); económicos y fiscales (retenciones, situación familiar del modelo 145, embargos); y datos de salud limitados a lo necesario para la nómina y la cotización (bajas por incapacidad temporal, accidentes de trabajo, grado de discapacidad).',
      'Operaciones: recogida, registro, conservación, consulta, modificación, cálculo, comunicación a organismos públicos por cuenta del cliente y supresión.',
    ] },
    { titulo: '3. Duración', texto: [
      'Este contrato dura lo mismo que la relación de servicios entre las partes y termina con ella, sin perjuicio de lo previsto en la cláusula 7.',
    ] },
    { titulo: '4. Obligaciones de Asesoría Madal', texto: [
      'a) Tratar los datos solo para prestar los servicios contratados y siguiendo las instrucciones documentadas del cliente: este contrato, el presupuesto aceptado y lo que nos comunique por el área de clientes o por escrito. Si una instrucción infringe la normativa de protección de datos, se lo diremos de inmediato.',
      'b) No usar los datos para fines propios ni comunicarlos a terceros, salvo a los organismos públicos a los que haya que presentarlos para prestar el servicio o cuando lo exija la ley.',
      'c) Garantizar que las personas autorizadas a tratar los datos se han comprometido a guardar confidencialidad, también después de terminar este contrato.',
      'd) Aplicar las medidas de seguridad adecuadas al riesgo (art. 32 RGPD): acceso personal con usuario y contraseña, cifrado de las comunicaciones, acceso limitado a quien lo necesita, copias de seguridad, certificados digitales personales y no enviar por correo datos sensibles que puedan ir por el área de clientes.',
      'e) Ayudar al cliente a atender los derechos de las personas afectadas (acceso, rectificación, supresión, oposición, limitación y portabilidad). Si una persona se dirige a nosotros para ejercerlos, se lo trasladaremos sin dilación.',
      'f) Ayudar al cliente, con la información de que dispongamos, a cumplir sus obligaciones de seguridad, de notificación de brechas, de evaluación de impacto y de consulta previa.',
      'g) Avisar al cliente sin dilación indebida, y en todo caso en un máximo de 48 horas desde que tengamos conocimiento, de cualquier brecha de seguridad que afecte a sus datos, con la información disponible para que pueda notificarla si procede.',
      'h) Llevar el registro de actividades de tratamiento que exige el artículo 30.2 del RGPD.',
      'i) Poner a disposición del cliente la información necesaria para demostrar que cumplimos este contrato y permitir las auditorías o inspecciones que realice él o un auditor que designe, con un preaviso razonable.',
    ] },
    { titulo: '5. Subencargados', texto: [
      'El cliente autoriza de forma general a Asesoría Madal a recurrir a otros encargados para prestar los servicios. Los que usamos hoy son: Cegid (programa de contabilidad y nóminas y Portal del Empleado); Supabase (base de datos y archivos del área de clientes); Contabo (servidor de las automatizaciones); Google (almacenamiento de documentos en Google Drive); Hostinger (correo electrónico); y Notion (gestión de tareas, solo con el nombre de la persona y de la empresa).',
      'Avisaremos al cliente de cualquier cambio en esta lista con antelación suficiente para que pueda oponerse. A cada subencargado le imponemos por contrato las mismas obligaciones de protección de datos que este contrato nos impone.',
      'Si algún subencargado trata datos fuera del Espacio Económico Europeo, será solo con las garantías del capítulo V del RGPD (decisión de adecuación, incluido el Marco de Privacidad de Datos UE-EE. UU., o cláusulas contractuales tipo).',
    ] },
    { titulo: '6. Obligaciones del cliente', texto: [
      'El cliente se compromete a entregar los datos de forma lícita y solo los necesarios para el servicio; a informar a sus trabajadores y demás personas afectadas de que su gestión la realiza una asesoría externa; a comunicarnos los datos por el área de clientes o los canales que le indiquemos; y a supervisar el tratamiento, incluidas las auditorías.',
    ] },
    { titulo: '7. Fin del contrato', texto: [
      'Al terminar los servicios, Asesoría Madal devolverá los datos al cliente o, si este lo pide, a la asesoría que indique, y después los suprimirá. Podremos conservarlos bloqueados, sin usarlos, mientras puedan derivarse responsabilidades de la prestación del servicio o lo exija la ley, y los suprimiremos al terminar esos plazos.',
    ] },
    { titulo: '8. Responsabilidad', texto: [
      'Si Asesoría Madal trata los datos para fines propios o incumple este contrato, será considerada responsable de ese tratamiento (art. 28.10 RGPD) y responderá de las infracciones en que haya incurrido.',
    ] },
    { titulo: '9. Aceptación y cambios', texto: [
      'El cliente acepta este contrato marcando las casillas del área de clientes. Queda registro de la fecha y hora, la dirección IP, el usuario, la persona que acepta y la versión del texto, y se genera un justificante en PDF. Vale como contrato por escrito en formato electrónico (art. 28.9 RGPD).',
      'Si cambiamos este contrato, publicaremos una nueva versión y pediremos que se acepte de nuevo. Se rige por la legislación española.',
    ] },
  ],
  ver: 'Leer el contrato completo',
  firmante: 'Nombre y apellidos de quien acepta',
  dni: 'DNI o NIE de quien acepta',
  acepto: 'He leído y acepto el contrato de encargado del tratamiento.',
  representa: 'Soy el titular o tengo capacidad para aceptarlo en nombre de la empresa.',
  boton: 'Aceptar el contrato',
  enviando: 'Guardando…',
  aceptado: 'Contrato de encargado del tratamiento aceptado el {fecha} por {nombre}.',
  descargar: 'Descargar el justificante (PDF)',
  pendienteAdmin: 'Este cliente aún no ha aceptado el contrato de encargado del tratamiento. Hasta que lo acepte, él no puede usar este apartado.',
  errorCampos: 'Escribe tu nombre y tu DNI o NIE y marca las dos casillas.',
  errorDni: 'El DNI o NIE no es válido. Revísalo.',
  errorServidor: 'No se ha podido guardar la aceptación. Inténtalo de nuevo en unos minutos o escríbenos a contacto@asesoriamadal.es.',
  pdfTitulo: 'Justificante de aceptación del contrato de encargado del tratamiento',
  pdfDatos: 'Datos de la aceptación',
  pdfCliente: 'Cliente (responsable)',
  pdfFirmante: 'Persona que acepta',
  pdfUsuario: 'Usuario del área de clientes',
  pdfFecha: 'Fecha y hora (Madrid)',
  pdfIp: 'Dirección IP',
  pdfNav: 'Navegador',
  pdfId: 'Referencia',
  pdfVersion: 'Versión del contrato',
  pdfHuella: 'Huella del texto (SHA-256)',
  pdfDeclaraciones: 'Casillas marcadas',
  pdfMedio: 'Aceptado electrónicamente en el área de clientes de asesoriamadal.es.',
  pdfTexto: 'Texto del contrato aceptado',
};

const CA: TextosEncargo = {
  titulo: 'Contracte d’encarregat del tractament',
  intro: 'Per portar les teves nòmines i la resta de la gestió laboral tractem dades dels teus treballadors per compte teu. La llei (art. 28 del RGPD) exigeix que això consti per escrit en un contracte. Llegeix-lo i accepta’l una sola vegada per fer servir aquest apartat.',
  partes: `Responsable del tractament: el client titular d’aquesta àrea de clients (persona o empresa), identificat amb el nom i el NIF que consten a la seva fitxa. Encarregat del tractament: ${ENCARGADO.nombre}, NIF ${ENCARGADO.nif}, ${ENCARGADO.domicilio}, ${ENCARGADO.correo} («Asesoría Madal»).`,
  clausulas: [
    { titulo: '1. Objecte', texto: [
      'Asesoría Madal tracta per compte del client les dades personals necessàries per prestar-li els serveis contractats: comptabilitat, impostos i, si els contracta, serveis laborals (nòmines, assegurances socials, altes, baixes i variacions, contractes, certificats i comunicacions amb la Seguretat Social, el SEPE i l’Agència Tributària).',
      'Aquest contracte regula aquest tractament d’acord amb l’article 28 del Reglament (UE) 2016/679 (RGPD) i l’article 33 de la Llei orgànica 3/2018 (LOPDGDD).',
    ] },
    { titulo: '2. Dades, persones afectades i operacions', texto: [
      'Persones afectades: treballadors i antics treballadors del client, socis i administradors, i clients i proveïdors que siguin persones físiques.',
      'Dades: identificatives i de contacte (nom, DNI o NIE, número de la Seguretat Social, domicili, telèfon, correu); laborals (contracte, categoria, jornada, salari, compte bancari); econòmiques i fiscals (retencions, situació familiar del model 145, embargaments); i dades de salut limitades al que cal per a la nòmina i la cotització (baixes per incapacitat temporal, accidents de treball, grau de discapacitat).',
      'Operacions: recollida, registre, conservació, consulta, modificació, càlcul, comunicació a organismes públics per compte del client i supressió.',
    ] },
    { titulo: '3. Durada', texto: [
      'Aquest contracte dura el mateix que la relació de serveis entre les parts i s’acaba amb ella, sens perjudici del que preveu la clàusula 7.',
    ] },
    { titulo: '4. Obligacions d’Asesoría Madal', texto: [
      'a) Tractar les dades només per prestar els serveis contractats i seguint les instruccions documentades del client: aquest contracte, el pressupost acceptat i el que ens comuniqui per l’àrea de clients o per escrit. Si una instrucció infringeix la normativa de protecció de dades, l’avisarem immediatament.',
      'b) No fer servir les dades per a finalitats pròpies ni comunicar-les a tercers, llevat dels organismes públics als quals s’hagin de presentar per prestar el servei o quan ho exigeixi la llei.',
      'c) Garantir que les persones autoritzades a tractar les dades s’han compromès a guardar-ne la confidencialitat, també després d’acabar aquest contracte.',
      'd) Aplicar les mesures de seguretat adequades al risc (art. 32 RGPD): accés personal amb usuari i contrasenya, xifratge de les comunicacions, accés limitat a qui ho necessita, còpies de seguretat, certificats digitals personals i no enviar per correu dades sensibles que puguin anar per l’àrea de clients.',
      'e) Ajudar el client a atendre els drets de les persones afectades (accés, rectificació, supressió, oposició, limitació i portabilitat). Si una persona s’adreça a nosaltres per exercir-los, l’hi traslladarem sense dilació.',
      'f) Ajudar el client, amb la informació de què disposem, a complir les seves obligacions de seguretat, de notificació de bretxes, d’avaluació d’impacte i de consulta prèvia.',
      'g) Avisar el client sense dilació indeguda, i en tot cas en un màxim de 48 hores des que en tinguem coneixement, de qualsevol bretxa de seguretat que afecti les seves dades, amb la informació disponible perquè la pugui notificar si escau.',
      'h) Portar el registre d’activitats de tractament que exigeix l’article 30.2 del RGPD.',
      'i) Posar a disposició del client la informació necessària per demostrar que complim aquest contracte i permetre les auditories o inspeccions que faci ell o un auditor que designi, amb un preavís raonable.',
    ] },
    { titulo: '5. Subencarregats', texto: [
      'El client autoritza de manera general Asesoría Madal a recórrer a altres encarregats per prestar els serveis. Els que fem servir avui són: Cegid (programa de comptabilitat i nòmines i Portal de l’Empleat); Supabase (base de dades i arxius de l’àrea de clients); Contabo (servidor de les automatitzacions); Google (emmagatzematge de documents a Google Drive); Hostinger (correu electrònic); i Notion (gestió de tasques, només amb el nom de la persona i de l’empresa).',
      'Avisarem el client de qualsevol canvi en aquesta llista amb prou antelació perquè s’hi pugui oposar. A cada subencarregat li imposem per contracte les mateixes obligacions de protecció de dades que aquest contracte ens imposa.',
      'Si algun subencarregat tracta dades fora de l’Espai Econòmic Europeu, serà només amb les garanties del capítol V del RGPD (decisió d’adequació, inclòs el Marc de Privadesa de Dades UE-EUA, o clàusules contractuals tipus).',
    ] },
    { titulo: '6. Obligacions del client', texto: [
      'El client es compromet a lliurar les dades de manera lícita i només les necessàries per al servei; a informar els seus treballadors i la resta de persones afectades que la seva gestió la fa una assessoria externa; a comunicar-nos les dades per l’àrea de clients o els canals que li indiquem; i a supervisar el tractament, incloses les auditories.',
    ] },
    { titulo: '7. Fi del contracte', texto: [
      'En acabar els serveis, Asesoría Madal retornarà les dades al client o, si ell ho demana, a l’assessoria que indiqui, i després les suprimirà. Les podrem conservar bloquejades, sense fer-les servir, mentre puguin derivar-se responsabilitats de la prestació del servei o ho exigeixi la llei, i les suprimirem en acabar aquests terminis.',
    ] },
    { titulo: '8. Responsabilitat', texto: [
      'Si Asesoría Madal tracta les dades per a finalitats pròpies o incompleix aquest contracte, serà considerada responsable d’aquest tractament (art. 28.10 RGPD) i respondrà de les infraccions en què hagi incorregut.',
    ] },
    { titulo: '9. Acceptació i canvis', texto: [
      'El client accepta aquest contracte marcant les caselles de l’àrea de clients. Queda registre de la data i hora, l’adreça IP, l’usuari, la persona que accepta i la versió del text, i es genera un justificant en PDF. Val com a contracte per escrit en format electrònic (art. 28.9 RGPD).',
      'Si canviem aquest contracte, publicarem una nova versió i demanarem que s’accepti de nou. Es regeix per la legislació espanyola.',
    ] },
  ],
  ver: 'Llegir el contracte complet',
  firmante: 'Nom i cognoms de qui accepta',
  dni: 'DNI o NIE de qui accepta',
  acepto: 'He llegit i accepto el contracte d’encarregat del tractament.',
  representa: 'Soc el titular o tinc capacitat per acceptar-lo en nom de l’empresa.',
  boton: 'Acceptar el contracte',
  enviando: 'Desant…',
  aceptado: 'Contracte d’encarregat del tractament acceptat el {fecha} per {nombre}.',
  descargar: 'Descarregar el justificant (PDF)',
  pendienteAdmin: 'Aquest client encara no ha acceptat el contracte d’encarregat del tractament. Fins que no l’accepti, ell no pot fer servir aquest apartat.',
  errorCampos: 'Escriu el teu nom i el teu DNI o NIE i marca les dues caselles.',
  errorDni: 'El DNI o NIE no és vàlid. Revisa’l.',
  errorServidor: 'No s’ha pogut desar l’acceptació. Torna-ho a provar d’aquí a uns minuts o escriu-nos a contacto@asesoriamadal.es.',
  pdfTitulo: 'Justificant d’acceptació del contracte d’encarregat del tractament',
  pdfDatos: 'Dades de l’acceptació',
  pdfCliente: 'Client (responsable)',
  pdfFirmante: 'Persona que accepta',
  pdfUsuario: 'Usuari de l’àrea de clients',
  pdfFecha: 'Data i hora (Madrid)',
  pdfIp: 'Adreça IP',
  pdfNav: 'Navegador',
  pdfId: 'Referència',
  pdfVersion: 'Versió del contracte',
  pdfHuella: 'Empremta del text (SHA-256)',
  pdfDeclaraciones: 'Caselles marcades',
  pdfMedio: 'Acceptat electrònicament a l’àrea de clients d’asesoriamadal.es.',
  pdfTexto: 'Text del contracte acceptat',
};

const EN: TextosEncargo = {
  titulo: 'Data processing agreement',
  intro: 'To run your payroll and the rest of your employment admin we process your employees’ data on your behalf. The law (Art. 28 GDPR) requires this to be set out in a written agreement. Read it and accept it once to use this section.',
  partes: `Controller: the client who holds this client area (individual or company), identified by the name and tax ID on their record. Processor: ${ENCARGADO.nombre}, tax ID ${ENCARGADO.nif}, ${ENCARGADO.domicilio}, ${ENCARGADO.correo} (“Asesoría Madal”).`,
  clausulas: [
    { titulo: '1. Purpose', texto: [
      'Asesoría Madal processes, on the client’s behalf, the personal data needed to provide the contracted services: accounting, taxes and, if contracted, employment services (payroll, social security contributions, hirings, terminations and changes, contracts, certificates and filings with the Social Security, the SEPE and the Tax Agency).',
      'This agreement governs that processing under Article 28 of Regulation (EU) 2016/679 (GDPR) and Article 33 of Spanish Organic Law 3/2018 (LOPDGDD).',
    ] },
    { titulo: '2. Data, data subjects and operations', texto: [
      'Data subjects: the client’s current and former employees, partners and directors, and customers and suppliers who are individuals.',
      'Data: identification and contact data (name, ID or NIE, Social Security number, address, phone, email); employment data (contract, category, working hours, salary, bank account); financial and tax data (withholdings, family situation for form 145, garnishments); and health data limited to what payroll and contributions require (sick leave, work accidents, degree of disability).',
      'Operations: collection, recording, storage, consultation, modification, calculation, disclosure to public bodies on the client’s behalf, and erasure.',
    ] },
    { titulo: '3. Term', texto: [
      'This agreement lasts as long as the service relationship between the parties and ends with it, without prejudice to clause 7.',
    ] },
    { titulo: '4. Obligations of Asesoría Madal', texto: [
      'a) Process the data only to provide the contracted services and on the client’s documented instructions: this agreement, the accepted quote and whatever the client tells us through the client area or in writing. If an instruction infringes data protection law, we will tell the client immediately.',
      'b) Not use the data for our own purposes or disclose it to third parties, except to the public bodies it must be filed with to provide the service or where the law requires it.',
      'c) Ensure that the people authorised to process the data have committed to confidentiality, also after this agreement ends.',
      'd) Apply security measures appropriate to the risk (Art. 32 GDPR): personal access with username and password, encrypted communications, access limited to those who need it, backups, personal digital certificates, and not sending by email sensitive data that can go through the client area.',
      'e) Help the client respond to data subjects’ rights (access, rectification, erasure, objection, restriction and portability). If a person contacts us to exercise them, we will pass the request on without delay.',
      'f) Help the client, with the information available to us, meet its obligations on security, breach notification, impact assessments and prior consultation.',
      'g) Notify the client without undue delay, and in any case within 48 hours of becoming aware of it, of any security breach affecting its data, with the information available so that it can report it if necessary.',
      'h) Keep the record of processing activities required by Article 30(2) GDPR.',
      'i) Make available to the client the information needed to show that we comply with this agreement and allow audits or inspections by the client or an auditor it appoints, with reasonable notice.',
    ] },
    { titulo: '5. Sub-processors', texto: [
      'The client gives Asesoría Madal general authorisation to engage other processors to provide the services. Those we use today are: Cegid (accounting and payroll software and Employee Portal); Supabase (database and files of the client area); Contabo (server running our automations); Google (document storage in Google Drive); Hostinger (email); and Notion (task management, only with the name of the person and the company).',
      'We will notify the client of any change to this list early enough for it to object. We impose on each sub-processor, by contract, the same data protection obligations that this agreement imposes on us.',
      'If a sub-processor processes data outside the European Economic Area, it will only do so with the safeguards of Chapter V GDPR (adequacy decision, including the EU-US Data Privacy Framework, or standard contractual clauses).',
    ] },
    { titulo: '6. Obligations of the client', texto: [
      'The client undertakes to provide the data lawfully and only what the service needs; to inform its employees and other data subjects that their admin is handled by an external firm; to send us the data through the client area or the channels we indicate; and to supervise the processing, including audits.',
    ] },
    { titulo: '7. End of the agreement', texto: [
      'When the services end, Asesoría Madal will return the data to the client or, if the client asks, to the firm it indicates, and will then erase it. We may keep it blocked, without using it, while liabilities may arise from the services or the law requires it, and will erase it when those periods end.',
    ] },
    { titulo: '8. Liability', texto: [
      'If Asesoría Madal processes the data for its own purposes or breaches this agreement, it will be considered a controller for that processing (Art. 28(10) GDPR) and will be liable for the infringements committed.',
    ] },
    { titulo: '9. Acceptance and changes', texto: [
      'The client accepts this agreement by ticking the boxes in the client area. The date and time, IP address, user, person accepting and version of the text are recorded, and a PDF receipt is generated. It is valid as a written agreement in electronic form (Art. 28(9) GDPR).',
      'If we change this agreement, we will publish a new version and ask for it to be accepted again. It is governed by Spanish law.',
    ] },
  ],
  ver: 'Read the full agreement',
  firmante: 'Full name of the person accepting',
  dni: 'ID or NIE of the person accepting',
  acepto: 'I have read and accept the data processing agreement.',
  representa: 'I am the account holder or I am authorised to accept it on behalf of the company.',
  boton: 'Accept the agreement',
  enviando: 'Saving…',
  aceptado: 'Data processing agreement accepted on {fecha} by {nombre}.',
  descargar: 'Download the receipt (PDF)',
  pendienteAdmin: 'This client has not accepted the data processing agreement yet. Until they do, they cannot use this section.',
  errorCampos: 'Enter your name and your ID or NIE and tick both boxes.',
  errorDni: 'The ID or NIE is not valid. Please check it.',
  errorServidor: 'We could not save the acceptance. Try again in a few minutes or write to contacto@asesoriamadal.es.',
  pdfTitulo: 'Receipt of acceptance of the data processing agreement',
  pdfDatos: 'Acceptance details',
  pdfCliente: 'Client (controller)',
  pdfFirmante: 'Person accepting',
  pdfUsuario: 'Client area user',
  pdfFecha: 'Date and time (Madrid)',
  pdfIp: 'IP address',
  pdfNav: 'Browser',
  pdfId: 'Reference',
  pdfVersion: 'Agreement version',
  pdfHuella: 'Fingerprint of the text (SHA-256)',
  pdfDeclaraciones: 'Boxes ticked',
  pdfMedio: 'Accepted electronically in the client area of asesoriamadal.es.',
  pdfTexto: 'Text of the accepted agreement',
};

export const TEXTOS_ENCARGO: Record<IdiomaEncargo, TextosEncargo> = { es: ES, ca: CA, en: EN };

/** El texto completo del contrato en un idioma, tal como se acepta: es lo que se resume en la huella y va en el PDF. */
export function textoContrato(idioma: IdiomaEncargo): string {
  const t = TEXTOS_ENCARGO[idioma];
  return [t.titulo, `${t.titulo} · ${VERSION_ENCARGO}`, t.partes, ...t.clausulas.flatMap((c) => [c.titulo, ...c.texto])].join('\n');
}
