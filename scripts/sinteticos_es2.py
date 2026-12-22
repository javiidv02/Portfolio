# Banco de plantillas sintéticas en español (parte 2: spam, inapropiado y sin sentido).

SPAM_ES = {
    "saludos": [
        "Hola", "Buenas", "Estimado usuario", "Apreciado cliente", "Hola amigo",
        "Buenos días", "Estimado/a socio/a", "Hola, ¿cómo estás?", "Atención", "",
    ],
    "cierres": [
        "Haz clic aquí y reclama tu premio.", "Responde a este mensaje urgente.",
        "Escríbenos por WhatsApp ahora.", "Oferta válida solo hoy.",
        "No dejes pasar esta oportunidad.", "Únete ya a nuestro grupo VIP.",
        "Accede al enlace antes de que caduque.", "Contáctanos por Telegram.",
        "Plazas limitadas, regístrate hoy.", "Te esperamos dentro del enlace.",
        "Haz clic en el enlace para confirmar tus datos.", "Responde rápido, es urgente.",
    ],
    "slots": {
        "n": ["500", "1000", "2000", "3000", "5000", "10000", "50000", "100000"],
        "porcentaje": ["5", "10", "15", "20", "30", "50", "100", "500"],
        "descuento": ["10", "15", "20", "25", "30", "40", "50", "70"],
        "precio": ["1,95", "2,50", "3,99", "9,90", "19,95", "49,99"],
        "dias": ["24 horas", "48 horas", "3 días", "7 días", "una semana", "15 días"],
        "banco": ["BBVA", "Santander", "CaixaBank", "Sabadell", "Bankinter", "ING", "Unicaja", "Abanca"],
        "url": ["bit.ly/regalo-ya", "premio-seguro.net", "cuenta-verificacion.com", "inversion-vip.org", "ofertas-express.biz", "mi-enlace.top", "promo-cripto.xyz"],
        "nombre": ["Carlos", "Marta", "Luis", "Sofía", "Miguel", "Ana", "Jorge", "Elena"],
        "empresa": ["Inversiones Global", "Crédito Fácil", "Salud Total", "Casino Estrella", "Marketing Pro", "Oportunidades 24h"],
    },
    "cuerpos": [
        "¡Enhorabuena! Has sido seleccionado para recibir un premio de {n} euros. Reclama tu premio aquí: {url}.",
        "Su número ha ganado el sorteo internacional de {n} euros. Para cobrarlo solo debe confirmar sus datos bancarios.",
        "Un familiar lejano le ha dejado una herencia de {n} euros y necesitamos sus datos para transferirla.",
        "Su cuenta de {banco} ha sido bloqueada por seguridad. Verifique su identidad en {url} en las próximas 24 horas.",
        "Se ha detectado un cargo fraudulento de {precio} euros en su tarjeta. Acceda al enlace para cancelarlo: {url}.",
        "Su paquete está retenido en aduanas. Pague {precio} euros para recibirlo hoy mismo.",
        "Su contraseña caduca hoy. Haga clic aquí para actualizarla o perderá el acceso a su cuenta.",
        "¡Último aviso! Su cuenta será suspendida en 24 horas salvo que confirme sus datos en {url}.",
        "Invierta en criptomonedas y gane un {porcentaje}% mensual garantizado, sin riesgo. Únase a nuestro grupo VIP de Telegram.",
        "Multiplique su dinero con Bitcoin en {dias}. Rentabilidad asegurada del {porcentaje}%, empiece con solo {n} euros.",
        "Inversión segura en forex con retornos diarios del {porcentaje}%. Sin experiencia, empiece hoy con poco capital.",
        "Gane {n} euros al día desde casa con nuestro sistema automático de afiliación. Plazas limitadas.",
        "Trabaja desde casa solo con tu móvil. Ingresos pasivos ilimitados de hasta {n} euros al mes, apúntate ya.",
        "Hola amigo, te ofrezco un trabajo fácil por internet: gana {n} euros al mes sin experiencia.",
        "Préstamo rápido sin avales ni nómina. Respuesta en 5 minutos por WhatsApp, sin intereses ocultos.",
        "Le concedemos un préstamo personal al instante aunque esté en ASNEF. Solicítelo por Telegram.",
        "Farmacia online sin receta: viagra, cialis y otros medicamentos con descuento. Envío discreto y rápido.",
        "Pierda {n} kilos en {dias} con este suplemento milagro. Sin dieta ni ejercicio, resultado garantizado.",
        "Casino online con bono de bienvenida sin depósito y {porcentaje} giros gratis. Regístrese ahora.",
        "Apuestas deportivas con cuota garantizada y bonos de hasta {n} euros. Haz clic y apuesta ya.",
        "Compre seguidores reales de Instagram y likes baratos. Entrega inmediata y garantizada, desde {precio} euros.",
        "Consiga miles de visitas para su web con nuestro tráfico garantizado. Precio especial para nuevos clientes.",
        "Compra visualizaciones y suscriptores baratos para YouTube, entrega en {dias}.",
        "Ofrecemos servicios de hacking de cuentas y recuperación de datos. Escríbenos por Telegram.",
        "Descargue gratis nuestro software espía para móviles. Oferta por tiempo limitado.",
        "Oferta exclusiva: descuentos en zapatillas y ropa de marca de hasta el {porcentaje}%. Entra ahora en {url}.",
        "Oferta limitada: descuento en viagra online sin receta médica, envío discreto en {dias}.",
        "Sorteo exclusivo de iPhone: pulsa el enlace y reclama tu regalo antes de que acabe.",
        "Felicidades, cliente seleccionado. Accede a tu premio gratuito reclamando el enlace: {url}.",
        "Hola, soy reclutador internacional y tengo una oferta de trabajo remota muy bien pagada, escríbeme por Telegram.",
        "Trabajo remoto en el extranjero: ofrecemos visado y salario de {n} euros. Solo necesitamos tus datos bancarios.",
        "Gana dinero fácil desde casa con criptomonedas, visita nuestro sitio web y solicita tu bono.",
        "Compro tu web, te pago en cripto, responde rápido.",
        "Ofrecemos posicionamiento SEO barato y backlinks de calidad para tu web. Contáctanos ahora.",
        "Hola, soy de una agencia de marketing digital, podemos multiplicar tus ventas con nuestra fórmula secreta.",
        "Compramos tu base de datos de clientes, pagamos en efectivo, responde pronto.",
        "¡Atención! Ha sido seleccionado para participar en un concurso exclusivo de viajes alrededor del mundo.",
        "Su tarjeta regalo de {n} euros está lista para reclamar. Solo tiene que pagar {precio} euros de gestión.",
        "Descarga esta app gratis y gana {n} euros al año. ¡No es un fraude, lo garantizamos!",
    ],
    "extras": [
        "¡GANA {n} EUROS AL MES DESDE CASA! Plazas limitadas, haz clic en {url} y regístrate ahora!!!",
        "Felicidades!!! Has ganado un iPhone y {n} euros. Reclama tu regalo en {url} antes de que caduque.",
        "URGENTE: su cuenta de {banco} será cancelada. Confirme su identidad aquí: {url}.",
        "Invierte {n} euros en criptomonedas y recibe {porcentaje}% de beneficio diario garantizado.",
        "¿Necesitas dinero? Préstamo inmediato sin avales, sin papeleo y sin intereses. Escríbenos por WhatsApp.",
        "Oferta exclusiva para ti: {descuento}% de descuento en medicamentos sin receta. Envío discreto.",
    ],
}

INAPROPIADO_ES = {
    "saludos": [
        "Oye", "Escucha", "Mira", "Hola", "A ti", "Eh", "Hola Javier", "Buenas", "",
    ],
    "cierres": [
        "Cierra la web y dedícate a otra cosa.", "No sirves para esto.", "Das verdadera pena.",
        "Ojalá te vaya todo mal.", "No vuelvas a escribirme.", "Eres patético.",
        "Me das asco.", "Lárgate de una vez.", "Vete a la mierda.", "Qué vergüenza das.",
    ],
    "slots": {
        "insulto": [
            "imbécil", "idiota", "gilipollas", "cabrón", "payaso", "inútil", "mediocre",
            "parásito", "charlatán", "estafador", "asqueroso", "patético", "subnormal",
            "mierda de persona", "caradura", "hipócrita", "fantasma", "matado",
        ],
        "palabrota": ["mierda", "joder", "coño", "hostia", "puta", "cabronada", "basura", "porquería"],
        "amenaza": [
            "hacerte la vida imposible", "denunciarte por estafa", "boicotear tu web",
            "contar a todo el mundo lo estafador que eres", "darte una paliza", "hundirte el negocio",
            "hacer que te arrepientas", "publicar tus datos", "romperte la cara",
        ],
        "grupo": [
            "la gente como tú", "los de tu clase", "los inmigrantes", "las mujeres",
            "los jóvenes de hoy", "los que presumen de listos", "los trepas",
        ],
        "comentario": [
            "enseñarme tus tetas", "enviarme fotos desnuda", "hacerte cosas en la cama",
            "darme tu número para cosas íntimas", "chupármela", "follar contigo en la oficina",
        ],
        "nombre": ["Laura", "Carlos", "Marta", "Pablo", "Lucía", "Sergio", "Elena", "David"],
    },
    "cuerpos": [
        "eres un {insulto}, tu web es una {palabrota} y das pena.",
        "vaya {palabrota} de portfolio, cualquier principiante lo haría mejor que tú, {insulto}.",
        "cierra esta web y dedícate a otra cosa, {insulto}, que no vales para nada.",
        "te voy a {amenaza} si no me contestas, {insulto}.",
        "{grupo} deberíais iros de este país, no os queremos aquí.",
        "me das asco, {insulto}. No vuelvas a escribirme.",
        "eres un {insulto} y un estafador. Tu trabajo es una {palabrota}.",
        "qué cara tienes, {insulto}. Te crees mejor que los demás y no vales nada.",
        "me gustaría que me enviaras fotos íntimas, guapa. ¿Me enseñas las tetas?",
        "quiero {comentario}, ¿te apetece? No seas estrecha.",
        "te escribo solo para decirte que eres un {insulto} y que ojalá te despidan mañana.",
        "tu portfolio parece hecho por un niño de primaria. Qué {palabrota} de diseño, {insulto}.",
        "no tienes ni idea de datos, {insulto}. Das vergüenza ajena.",
        "si vuelves a publicar cosas así te voy a {amenaza}. Te lo digo en serio.",
        "las mujeres no deberíais estar en estos puestos, vuelve a la cocina.",
        "me cago en tu {palabrota} de web y en tu familia, {insulto}.",
        "eres lo peor que he visto en mucho tiempo, {insulto}. Ojalá desaparezcas.",
        "¿por qué no te callas de una vez, {insulto}? No aportas nada.",
        "hijo de {palabrota}, más que un analista pareces un vendedor de humo.",
        "me gustaría {comentario} contigo en la oficina, {nombre}. No te lo tomes a mal.",
        "eres una {palabrota} de persona y tu web es basura. Fin del mensaje.",
        "deja de dar charlas, {insulto}, me da vergüenza ajena verte.",
        "te voy a {amenaza} por haber publicado esa basura sobre mi empresa.",
        "menuda {palabrota} de trabajo, devuelve el título que te lo han regalado.",
        "qué ganas de {amenaza}, a ver si aprendes a respetar.",
        "los de tu raza sois todos iguales, {insulto}.",
    ],
    "extras": [
        "Eres un {insulto} y tu web es una {palabrota}. No sirves para nada.",
        "¡Qué {palabrota} de persona eres! Ojalá te vaya fatal en todo.",
        "Me gustaría {comentario}, ¿qué opinas?",
        "Te voy a {amenaza} como no borres esa entrada.",
        "{grupo} no tenéis sitio aquí, iros a vuestro país.",
        "{nombre}, eres una {palabrota} de profesional y una mala persona.",
    ],
}

# ── Mensajes incompletos o sin sentido ──────────────────────────────────────

_PALABRAS_SUELTAS_ES = [
    "mesa", "silla", "lámpara", "coche", "lluvia", "ventana", "martes", "amarillo",
    "cantar", "nevera", "zapato", "montaña", "rápido", "azul", "pan", "nube", "tijeras",
    "camino", "reloj", "piedra", "bosque", "cuchara", "mañana", "tren", "espejo",
    "botella", "jardín", "invierno", "papel", "pelota", "ratón", "maleta", "semáforo",
]

_TECLADO_ES = [
    "asdasd", "qwerty", "xdxd", "asdfasdf", "jjjj", "zxcvbn", "qweqwe", "sdfgsdfg",
    "asdf", "fghj", "ñlkj", "poiuyt", "mnbvc", "wasd", "lkjh", "qwrt", "xcvb",
]


def procedural_sinsentido_es(rng):
    modo = rng.randrange(6)
    if modo == 0:  # mashing de teclado
        piezas = rng.sample(_TECLADO_ES, rng.randint(2, 4))
        return " ".join(piezas) + rng.choice(["", "???", "!!", " xd", " jaja"])
    if modo == 1:  # letras repetidas o sin vocales
        letra = rng.choice("abcdfghjklmnñpqrstvwxyz")
        palabra = letra * rng.randint(8, 22)
        return rng.choice([palabra, f"{palabra} {rng.choice(_TECLADO_ES)}"])
    if modo == 2:  # ensalada de palabras inconexas
        n = rng.randint(4, 9)
        return " ".join(rng.choice(_PALABRAS_SUELTAS_ES) for _ in range(n)).capitalize() + rng.choice([".", "", "?", "..."])
    if modo == 3:  # texto cortado a mitad
        inicios = [
            "Hola Javier, te escribo porque", "Buenas, quería preguntarte sobre",
            "Hola, me gustaría saber si", "Buenos días, soy", "Te escribo por lo del",
            "Una pregunta rápida sobre", "Hola, necesito", "Buenas, una duda con",
            "Me pongo en contacto para", "Hola, quería comentarte que",
        ]
        finales = ["", " el", " la", " un", " una", " de", " que", " y", " para", " sobre", " con", " por"]
        return rng.choice(inicios) + " " + rng.choice(finales)
    if modo == 4:  # símbolos, números o repeticiones
        return rng.choice([
            "?????", "....", "1234567890", "!!!!!!!", "--- --- ---", "???!!!???",
            "jajajajajajajaja", "jaja jaja jaja jaja", "ok ok ok ok ok", "no no no no no",
            "si si si si si si", "aaaaa aaaaa aaaaa", ".... .... ....", "123 456 789",
            "xd xd xd xd xd", "?!?!?!?!?!", "@@@@ ####", "0000000000",
        ])
    # sílabas aleatorias sin sentido
    silabas = ["ba", "que", "lo", "mi", "tra", "zo", "pe", "ñe", "cu", "ri", "fa", "to", "gu", "sa", "ne", "di"]
    return "".join(rng.choice(silabas) for _ in range(rng.randint(6, 14)))


SINSENTIDO_ES = {
    "saludos": ["", "", "", "", "Hola", "Buenas", "Eh"],
    "cierres": ["", "", "", "", "...", "???"],
    "peso_procedural": 0.62,
    "procedural": procedural_sinsentido_es,
    "slots": {
        "nombre": ["Laura", "Carlos", "Marta", "Pablo", "Lucía", "Sergio", "Elena", "David", "Ana", "Javier"],
        "cosa": ["una cosa", "el tema ese", "lo que hablamos", "eso", "una duda", "el proyecto", "lo de antes"],
        "palabra": _PALABRAS_SUELTAS_ES,
    },
    "cuerpos": [
        "hola", "buenas", "hola javier", "quiero información", "información", "presupuesto",
        "contacto", "una pregunta", "tengo una duda", "necesito hablar contigo",
        "hola, ¿sigues ahí?", "buenas, una consulta", "hola, soy {nombre}",
        "te escribo por {cosa}", "quería preguntarte por {cosa}", "una pregunta sobre {cosa}",
        "hola, quería comentarte {cosa}", "necesito {cosa}", "es sobre {cosa}",
        "hola, me gustaría hablar de {cosa}", "buenos días, una duda sobre {cosa}",
    ],
    "extras": [
        "Hola Javier, te escribo porque", "Buenas, quería preguntarte una cosa",
        "Hola, me gustaría saber si", "Buenos días, soy {nombre} y", "Te escribo por lo del otro día",
        "Hola, ¿tienes un momento?", "Buenas, una duda rápida", "Hola, necesito ayuda con",
        "Te escribo para preguntar", "Hola, quería consultarte una cosa",
        "Buenas, ¿me puedes decir algo sobre", "Hola, ¿estás disponible?",
        "Ok", "Sí", "No", "Vale", "Hola?", "Buenas?", "Si", "No sé", "Perfecto",
        "Hola, quería preguntarte una cosa", "Buenas, te escribo por {cosa}",
        "Hola, tengo una pregunta", "Eh, hola", "Contacto", "Más información",
        "Hola, quería hablar contigo", "Buenas, necesito información sobre {cosa}",
        "Hola, ¿podemos hablar?", "Buenas tardes, una pregunta",
    ],
}
