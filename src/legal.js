// Single source of truth for the support email and public legal/support copy (S4).
export const SUPPORT_EMAIL = 'support@sphir.io'

export const LEGAL_PAGES = {
  en: {
    privacy: {
      title: 'Privacy Policy',
      updated: 'Effective December 26, 2026',
      sections: [
        {
          heading: 'What we store',
          items: [
            'Account data: your name, email address, username, and your password stored as a one-way hash.',
            'Content: your cards, collections, links, tags, and the images added to cards.',
            'Social and safety: who you follow, who follows you, and the reports and blocks you make.',
            'Photos: a photo’s location is never read or stored.',
          ],
        },
        {
          heading: 'Where your data lives and security',
          paragraphs: [
            'Your data is stored on Sphir’s servers, hosted on Render, and protected in transit with HTTPS. The iPhone app also keeps a copy on your phone.',
          ],
        },
        {
          heading: 'Visibility and sharing',
          paragraphs: [
            'New cards and collections are private by default. You can open a collection to approved followers ("Connections") or to anyone ("Public"). A public share link shows the shared item to anyone who has the link, along with the owner’s first name and last initial.',
            'Other people can find you by username and see your name, your username, your follower counts, and the collections open to them. If you block someone, you stop following each other and no longer see each other in Sphir.',
          ],
        },
        {
          heading: 'AI features and link previews',
          paragraphs: [
            'Sphir uses Claude, by Anthropic, to suggest a title, description, type, and collection. Sphir asks before using AI for the first time, in the iPhone app and on the website, and choosing "No AI" sends nothing; you can change this in Settings. For links, the page’s address and text are sent; for screenshots on the website, only the text found in the image is sent, not the image itself. In the iPhone app, a photo itself is sent only if you allow it.',
            'The names of your collections are sent as well so AI can suggest where to file the card. Your name, email address, and password are never sent to AI.',
            'When you save a link, the Sphir server requests the page to build its preview.',
          ],
        },
        {
          heading: 'No ads, no tracking, no selling data',
          paragraphs: [
            'Sphir has no ads, no analytics, and no tracking, and we never sell your data. Data is shared only with our hosting provider (Render) and Anthropic to provide the service.',
            'On the website, your browser also asks Google for the text fonts and for the icons of the sites you save, so Google receives the address of those sites, not your cards.',
          ],
        },
        {
          heading: 'Deleting your data',
          paragraphs: [
            `You can delete cards and collections at any time. To delete your account and all its data, use Settings → Delete Account in the iPhone app or on the website, or write to ${SUPPORT_EMAIL}.`,
          ],
        },
        {
          heading: 'Children',
          paragraphs: [
            'Sphir is not directed at children.',
          ],
        },
      ],
    },
    support: {
      title: 'Support',
      sections: [
        {
          heading: 'Adding cards',
          paragraphs: [
            'You can add a card by pasting a link, picking a photo or screenshot, or writing your own note.',
          ],
        },
        {
          heading: 'Collections and visibility',
          paragraphs: [
            'New cards and collections start private. You can keep a collection Private, share it with approved followers ("Connections"), or make it Public. You can also create a public share link for a card or collection.',
          ],
        },
        {
          heading: 'Saving from other apps on iPhone',
          paragraphs: [
            'Use the iPhone share sheet in Safari or other apps to save links and images directly to Sphir.',
          ],
        },
        {
          heading: 'Where data is stored',
          paragraphs: [
            'Your Sphirs are stored on Sphir’s servers hosted on Render. The iPhone app also keeps a local copy on your phone.',
          ],
        },
        {
          heading: 'What is sent to AI',
          paragraphs: [
            'Sphir uses Claude by Anthropic to suggest titles, descriptions, types, and collections. Sphir asks before using AI for the first time, in the iPhone app and on the website, and choosing "No AI" sends nothing; you can change this in Settings. For links, the address and page text are sent; on the website, screenshots send only extracted text. In the iPhone app, photos are sent only if you allow it. Collection names are included, while your name, email, and password are never sent.',
          ],
        },
        {
          heading: 'Reporting content or blocking someone',
          paragraphs: [
            `You can report content or block a user from their profile in the iPhone app or on the website, or by writing to ${SUPPORT_EMAIL}.`,
          ],
        },
        {
          heading: 'Forgot your password?',
          paragraphs: [
            `Write to ${SUPPORT_EMAIL} from your account’s email address and we will help you recover access.`,
          ],
        },
        {
          heading: 'Deleting your account',
          paragraphs: [
            `Open Settings → Delete Account in the iPhone app or on the website, or write to ${SUPPORT_EMAIL} from your account’s email address.`,
          ],
        },
        {
          heading: 'Contact',
          paragraphs: [
            `Questions or feedback? Reach us at ${SUPPORT_EMAIL}.`,
          ],
        },
      ],
    },
    terms: {
      title: 'Terms of Use',
      sections: [
        {
          heading: 'Who can use Sphir',
          paragraphs: [
            'Sphir is not directed at children. By creating an account, you confirm you are old enough to agree to these terms, will provide accurate information, and will keep your password secure.',
          ],
        },
        {
          heading: 'Your content',
          paragraphs: [
            'You own the cards, collections, and images you save on Sphir. You give Sphir permission to store and display your content as needed to run the service, including when you choose to share it with Connections or Public.',
          ],
        },
        {
          heading: 'Acceptable use',
          paragraphs: [
            'Do not save or share illegal, abusive, harassing, sexually explicit, or violent content, or use Sphir for spam or to interfere with the service.',
          ],
        },
        {
          heading: 'Reports and enforcement',
          paragraphs: [
            'Reports are reviewed. Content or accounts that break these rules may be hidden or removed.',
          ],
        },
        {
          heading: 'No warranty',
          paragraphs: [
            'Sphir is provided "as is" without warranties of any kind, to the extent allowed by law.',
          ],
        },
        {
          heading: 'Contact',
          paragraphs: [
            `If you have questions about these terms, write to ${SUPPORT_EMAIL}.`,
          ],
        },
      ],
    },
  },
  es: {
    privacy: {
      title: 'Política de privacidad',
      updated: 'Vigente desde el 26 de diciembre de 2026',
      sections: [
        {
          heading: 'Qué guardamos',
          items: [
            'Datos de cuenta: tu nombre, correo electrónico, nombre de usuario y tu contraseña guardada como un hash unidireccional.',
            'Contenido: tus tarjetas, colecciones, enlaces, etiquetas y las imágenes agregadas a las tarjetas.',
            'Social y seguridad: a quién sigues, quién te sigue, y los reportes y bloqueos que haces.',
            'Fotos: nunca se lee ni se guarda la ubicación de una foto.',
          ],
        },
        {
          heading: 'Dónde viven tus datos y seguridad',
          paragraphs: [
            'Tus datos se guardan en los servidores de Sphir, alojados en Render, y se protegen en tránsito con HTTPS. La app de iPhone también guarda una copia en tu teléfono.',
          ],
        },
        {
          heading: 'Visibilidad y uso compartido',
          paragraphs: [
            'Las tarjetas y colecciones nuevas son privadas por defecto. Puedes abrir una colección a seguidores aprobados ("Conexiones") o a cualquier persona ("Público"). Un enlace público muestra el elemento a quien lo tenga, junto con el nombre y la inicial del apellido de su dueño.',
            'Otras personas pueden encontrarte por tu nombre de usuario y ver tu nombre, tu nombre de usuario, cuántos seguidores tienes y las colecciones abiertas para ellas. Si bloqueas a alguien, dejan de seguirse y ya no se ven en Sphir.',
          ],
        },
        {
          heading: 'Funciones de IA y vistas previas de enlaces',
          paragraphs: [
            'Sphir usa Claude, de Anthropic, para sugerir título, descripción, tipo y colección. Sphir pregunta antes de usar la IA por primera vez, en la app de iPhone y en el sitio web, y elegir "Sin IA" no envía nada; puedes cambiarlo en Configuración. Para enlaces se envía la dirección y el texto de la página; para capturas en el sitio web, solo el texto encontrado en la imagen, no la imagen. En la app de iPhone la foto solo se envía si tú lo permites.',
            'También se envían los nombres de tus colecciones para sugerir dónde guardarla. Tu nombre, correo electrónico y contraseña nunca se envían.',
            'Cuando guardas un enlace, el servidor de Sphir solicita la página para armar su vista previa.',
          ],
        },
        {
          heading: 'Sin anuncios, sin rastreo y sin venta de datos',
          paragraphs: [
            'Sphir no tiene anuncios, ni analíticas, ni rastreo, y nunca vendemos tus datos. Los datos se comparten únicamente con nuestro proveedor de alojamiento (Render) y Anthropic para ofrecer el servicio.',
            'En el sitio web, tu navegador también le pide a Google las tipografías y los íconos de los sitios que guardas, así que Google recibe la dirección de esos sitios, no tus tarjetas.',
          ],
        },
        {
          heading: 'Cómo eliminar tus datos',
          paragraphs: [
            `Puedes eliminar tarjetas y colecciones en cualquier momento. Para eliminar tu cuenta y todos sus datos, ve a Configuración → Eliminar cuenta en la app de iPhone o en el sitio web, o escribe a ${SUPPORT_EMAIL}.`,
          ],
        },
        {
          heading: 'Menores de edad',
          paragraphs: [
            'Sphir no está dirigido a niños.',
          ],
        },
      ],
    },
    support: {
      title: 'Soporte',
      sections: [
        {
          heading: 'Cómo agregar una tarjeta',
          paragraphs: [
            'Puedes agregar una tarjeta pegando un enlace, eligiendo una foto o captura de pantalla, o escribiendo tu propia nota.',
          ],
        },
        {
          heading: 'Colecciones y quién puede verlas',
          paragraphs: [
            'Las tarjetas y colecciones nuevas son privadas. Puedes dejar una colección como Privada, compartirla con seguidores aprobados ("Conexiones") o hacerla Pública. También puedes crear un enlace público para compartir una tarjeta o colección.',
          ],
        },
        {
          heading: 'Guardar desde otras apps en iPhone',
          paragraphs: [
            'Usa la hoja para compartir de iPhone en Safari u otras apps para guardar enlaces e imágenes directo en Sphir.',
          ],
        },
        {
          heading: 'Dónde se guardan los datos',
          paragraphs: [
            'Tus Sphirs se guardan en los servidores de Sphir alojados en Render. La app de iPhone también mantiene una copia local en tu teléfono.',
          ],
        },
        {
          heading: 'Qué se envía a la IA',
          paragraphs: [
            'Sphir usa Claude de Anthropic para sugerir títulos, descripciones, tipos y colecciones. Sphir pregunta antes de usar la IA por primera vez, en la app de iPhone y en el sitio web, y elegir "Sin IA" no envía nada; puedes cambiarlo en Configuración. En enlaces se envía la dirección y el texto de la página; en la web, las capturas envían solo el texto extraído. En la app de iPhone solo se envían fotos si lo permites. Se incluyen los nombres de tus colecciones; tu nombre, correo y contraseña nunca se envían.',
          ],
        },
        {
          heading: 'Reportar contenido o bloquear a alguien',
          paragraphs: [
            `Puedes reportar contenido o bloquear a una persona desde su perfil en la app de iPhone o en el sitio web, o escribiendo a ${SUPPORT_EMAIL}.`,
          ],
        },
        {
          heading: '¿Olvidaste tu contraseña?',
          paragraphs: [
            `Escribe a ${SUPPORT_EMAIL} desde el correo de tu cuenta y te ayudamos a recuperar el acceso.`,
          ],
        },
        {
          heading: 'Cómo eliminar tu cuenta',
          paragraphs: [
            `Ve a Configuración → Eliminar cuenta en la app de iPhone o en el sitio web, o escribe a ${SUPPORT_EMAIL} desde el correo de tu cuenta.`,
          ],
        },
        {
          heading: 'Contacto',
          paragraphs: [
            `¿Dudas o comentarios? Escríbenos a ${SUPPORT_EMAIL}.`,
          ],
        },
      ],
    },
    terms: {
      title: 'Términos de uso',
      sections: [
        {
          heading: 'Quién puede usar Sphir',
          paragraphs: [
            'Sphir no está dirigido a niños. Al crear una cuenta confirmas que tienes edad suficiente para aceptar estos términos, que darás información veraz y que mantendrás segura tu contraseña.',
          ],
        },
        {
          heading: 'Tu contenido',
          paragraphs: [
            'Tú eres dueño de las tarjetas, colecciones e imágenes que guardas en Sphir. Nos das permiso para almacenar y mostrar tu contenido según sea necesario para operar el servicio, incluso cuando eliges compartirlo con Conexiones o de forma Pública.',
          ],
        },
        {
          heading: 'Uso aceptable',
          paragraphs: [
            'No guardes ni compartas contenido ilegal, abusivo, de acoso, sexualmente explícito o violento, ni uses Sphir para enviar spam o interferir con el servicio.',
          ],
        },
        {
          heading: 'Reportes y medidas',
          paragraphs: [
            'Los reportes se revisan. El contenido o las cuentas que incumplan estas reglas pueden ocultarse o eliminarse.',
          ],
        },
        {
          heading: 'Sin garantía',
          paragraphs: [
            'Sphir se ofrece "tal cual", sin garantías de ningún tipo, en la medida que la ley lo permita.',
          ],
        },
        {
          heading: 'Contacto',
          paragraphs: [
            `Si tienes dudas sobre estos términos, escribe a ${SUPPORT_EMAIL}.`,
          ],
        },
      ],
    },
  },
}

export function getLegalPage(page, lang = 'en') {
  const dict = LEGAL_PAGES[lang] || LEGAL_PAGES.en
  return dict[page] || LEGAL_PAGES.en[page] || null
}
