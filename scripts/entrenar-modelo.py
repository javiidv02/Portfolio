#!/usr/bin/env python3
"""Genera api/contacto-modelo.js: pesos de un clasificador Naive Bayes multinomial
(spam vs. mensaje legítimo) entrenado con un corpus breve en español.

Uso:  python scripts/entrenar-modelo.py
El modelo resultante es un objeto JS con el sesgo (log-ratio de priors) y el
log-ratio de verosimilitud de cada palabra; no requiere dependencias en tiempo
de ejecución y se usa dentro de la función serverless api/contacto.js.
"""

import math
import os
import re
import unicodedata

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DESTINO = os.path.join(RAIZ, "api", "contacto-modelo.js")

# ── Corpus de entrenamiento (español) ────────────────────────────────────────
# Mensajes legítimos habituales en un portfolio (reclutadores, colegas, estudiantes)
HAM = [
    "Hola Javier, he visto tu portfolio y me gustaria hablar contigo sobre una oportunidad de analista de datos.",
    "Buenas, soy reclutadora de una consultora y buscamos perfiles de marketing science. Podriamos agendar una llamada?",
    "Hola, me interesa tu proyecto de inferencia causal, podrias compartir mas detalles sobre la metodologia?",
    "Buenos dias, queria comentarte una posible colaboracion en un proyecto de medicion de audiencias.",
    "Hola Javier, te escribo porque estamos buscando un analista de marketing mix modeling para nuestro equipo.",
    "Me gusto mucho tu TFG sobre el modulo de Lipschitz, has publicado el codigo?",
    "Hola, tengo una duda sobre el articulo de correlacion y causalidad, lo has aplicado en algun proyecto real?",
    "Buenas tardes, soy estudiante de estadistica y me gustaria preguntarte por el master en ciencia de datos.",
    "Hola, estarias disponible para una entrevista breve sobre marketing analytics?",
    "Buenas, contactamos desde el equipo de datos para proponerte una charla en un meetup.",
    "Hola Javier, enhorabuena por la web. Queria consultarte por una colaboracion freelance.",
    "Buenos dias, me llamo Laura y trabajo en una agencia de medios; nos interesa tu perfil para un proyecto.",
    "Hola, queria pedirte informacion sobre tus servicios de medicion de campanas.",
    "Buenas, vi tu perfil en LinkedIn y me gustaria conocer tu disponibilidad.",
    "Hola, soy profesor de la universidad y queria invitarte a una charla sobre geo-experimentos.",
    "Hola Javier, trabajamos en el sector retail y nos gustaria mejorar la medicion de nuestras promociones.",
    "Buenas, he leido tu articulo sobre marketing mix modeling y tengo varias preguntas tecnicas.",
    "Hola, soy analista de datos en una startup y me encantaria intercambiar impresiones sobre atribucion.",
    "Buenas tardes, te escribo para preguntarte si realizas proyectos de consultoria de analitica web.",
    "Hola Javier, me ha gustado mucho como explicas los conceptos de causalidad, tienes algun libro recomendado?",
    "Buenas, organizamos un webinar sobre analitica digital y nos gustaria contar contigo como ponente.",
    "Hola, soy director de marketing y queria saber si puedes ayudarnos con un test de incrementalidad.",
    "Buenos dias Javier, te contacto porque una companera me ha hablado muy bien de tu trabajo.",
    "Hola, estoy preparando una tesis sobre geo-experimentos y me gustaria citar tu proyecto, que opinas?",
    "Buenas, nos gustaria enviarte una propuesta de colaboracion para un articulo conjunto.",
    "Hola Javier, queria agradecerte la claridad de tu web y preguntarte por tu disponibilidad para un proyecto.",
    "Buenos dias, escribo desde una editorial para proponerte participar en un libro sobre ciencia de datos.",
    "Hola, soy consultor y buscamos un especialista en medicion publicitaria para un cliente del sector alimentacion.",
    "Hola, me llamo Carlos y trabajo en banca; estamos evaluando proveedores de atribucion y me gustaria conocer tu enfoque.",
    "Buenas, he visto que has trabajado con Causal Impact y GeoLift; podriamos hablar de un posible proyecto?",
    "Hola Javier, tengo una oferta de empleo como data scientist junior, te interesa que te cuente los detalles?",
    "Buenos dias, escribo para pedirte permiso y citar tu articulo sobre causalidad en mi trabajo de fin de master.",
    "Hola, me ha encantado tu web y queria saber si haces mentorias sobre estadistica aplicada.",
    "Buenas, soy periodista y estoy preparando un reportaje sobre marketing science, te importaria responder unas preguntas?",
    "Hola Javier, una amiga me recomendo tu portfolio y me gustaria hablar contigo por si encajas en una vacante.",
    "Hola, te escribo por la web para preguntarte una duda sobre tu articulo de atribucion.",
    "Buenas, queria hacerte una consulta sobre la medicion de campanas y el uso de grupos de control.",
    "Hola Javier, gracias por compartir tus proyectos. Te dejo aqui mi mensaje por si podemos colaborar.",
    "Buenos dias, me gustaria pedirte informacion sobre tus tarifas y disponibilidad para un proyecto.",
    "Hola, enhorabuena por el articulo. Una pregunta breve: que libreria de Python usas para los modelos?",
    "Buenas tardes, hemos leido tu web y nos gustaria proponerte una entrevista para nuestra seccion de datos.",
    "Hola, mi nombre es Pablo y estudio Estadistica; me gustaria resolver una duda sobre tu TFG.",
    "Buenos dias, queremos pedirte un presupuesto para un analisis de incrementalidad de nuestras campanas.",
    "Hola, solo paso para darte las gracias por los articulos y preguntarte por bibliografia recomendada.",
]

SPAM = [
    "Gana dinero facil desde casa con criptomonedas, visita nuestro sitio web y solicita tu bono.",
    "Hola, ofrecemos posicionamiento SEO barato y backlinks de calidad para tu web. Contactanos ahora.",
    "Enhorabuena! Has ganado un premio de 1000 euros, reclama tu premio aqui.",
    "Compre seguidores baratos para Instagram y likes automaticos, envio rapido y garantizado.",
    "Hola, soy de una agencia de marketing digital, podemos multiplicar tus ventas con nuestra formula secreta.",
    "Prestamo rapido sin avales ni intereses, solicitalo por WhatsApp.",
    "Invierte en criptomonedas y consigue rentabilidad garantizada 500% mensual.",
    "Visita mi perfil y descubre como trabajo desde casa ganando miles de euros al mes.",
    "Oferta limitada: descuento en viagra online sin receta medica, envio discreto.",
    "Hola amigo, te ofrezco un trabajo facil desde casa por internet, gana 3000 euros al mes sin experiencia.",
    "Casino online bono de bienvenida gratis tragamonedas y apuestas deportivas.",
    "Compro tu web, te pago en cripto, responde rapido.",
    "Quiero ofrecerte publicidad para tu web con enlaces patrocinados, precio especial.",
    "Hola, queremos vender seguidores, visitas y bots para tus redes sociales barato.",
    "Necesitas un prestamo personal? Te lo concedemos sin nomina ni papeleo.",
    "Gana hasta 500 euros al dia con nuestro sistema automatico de afiliacion, plazas limitadas.",
    "Ofrecemos servicios de hacking de cuentas y recuperacion de datos, escribenos por Telegram.",
    "Compra criptomonedas ahora y obten beneficios diarios sin riesgo, unete a nuestro grupo VIP.",
    "Haz crecer tu Instagram con seguidores reales y likes baratos, pide tu prueba gratis.",
    "Farmacia online sin receta: viagra, cialis y otros medicamentos con descuento.",
    "Trabaja desde casa solo con tu movil, ingresos pasivos ilimitados, apuntate ya.",
    "Tu web no aparece en Google? Te posicionamos en primera pagina con garantia, precio especial.",
    "Sorteo exclusivo de iPhone, pulsa el enlace y reclama tu regalo antes de que acabe.",
    "Ofrecemos prestamos al instante sin papeleo y sin intereses ocultos, contacta por WhatsApp.",
    "Multiplica tus ventas con nuestro marketing digital agresivo, resultados garantizados en una semana.",
    "Vende tus fotos y gana dinero facil, registrate gratis en nuestra plataforma.",
    "Compramos tu base de datos de clientes, pagamos en efectivo, responde pronto.",
    "Descarga gratis nuestro software espia para moviles, oferta por tiempo limitado.",
    "Inversion segura en forex con retornos diarios, sin experiencia, empieza hoy con poco capital.",
    "Hola, tengo un sistema probado para ganar dinero en internet, te paso el enlace de mi curso.",
    "Compre visualizaciones y suscriptores baratos para YouTube, entrega inmediata.",
    "Oferta exclusiva: descuentos en zapatillas y ropa de marca hasta 80%, entra ahora.",
    "Hola, soy reclutador internacional y tengo una oferta de trabajo remota muy bien pagada, escribeme por Telegram.",
    "Felicidades cliente seleccionado, accede a tu premio gratuito reclamando el enlace.",
    "Te recomendamos nuestro casino online con bonos sin deposito y giros gratis.",
]

VOCAB_MIN = 2
ALFA_LAPLACE = 1.0
RECORTE = 3.0

# Palabras vacías del español: no aportan señal y evitan que una sola preposición
# o artículo desconocido incline el resultado.
IRRELEVANTES = set(
    """
    de la el en y a los las un una unos unas del al que se su sus por para con sin sobre entre hasta desde
    como cuando donde muy mas pero sino porque pues tambien tampoco ya aun asi solo todo toda todos todas
    este esta estos estas ese esa esos esas aquel aquella esto eso aquello mi mis tu tus nuestro nuestra
    nuestros nuestras vuestro vuestra yo ella nosotras vosotros vosotras ellos ellas me te nos os les lo le
    es son era eran fue fueron ser estar estoy estas estamos estan he has ha hemos han haber hay tengo
    tienes tiene tenemos tienen hacer hago hace hacemos hacen poder puedo puedes puede podemos pueden quiero
    quieres quiere queremos quieren gustaria encantaria si ni o u e mucho mucha muchos muchas poco poca pocos
    pocas algo nada alguien nadie algun alguna algunos algunas ningun ninguna cada otro otra otros otras mismo
    misma tanto tanta tan menos aqui alli ahora despues antes hoy manana ayer siempre nunca quizas tal vez
    vamos voy vas va van soy eres somos estaba estaban estado sido siendo habia habian hubo
    """.split()
)


def tokens(texto: str):
    t = unicodedata.normalize("NFD", texto.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return [w for w in re.findall(r"[a-z0-9]{2,}", t) if w not in IRRELEVANTES]


def main():
    docs = [(tokens(x), 0) for x in HAM] + [(tokens(x), 1) for x in SPAM]
    vocab = sorted({w for d, _ in docs for w in d})
    total = {0: 0, 1: 0}
    cuenta = {0: {}, 1: {}}
    for d, y in docs:
        total[y] += len(d)
        for w in d:
            cuenta[y][w] = cuenta[y].get(w, 0) + 1

    n0 = sum(1 for _, y in docs if y == 0)
    n1 = sum(1 for _, y in docs if y == 1)
    sesgo = math.log(n1 / n0)
    pesos = {}
    for w in vocab:
        p0 = (cuenta[0].get(w, 0) + ALFA_LAPLACE) / (total[0] + ALFA_LAPLACE * len(vocab))
        p1 = (cuenta[1].get(w, 0) + ALFA_LAPLACE) / (total[1] + ALFA_LAPLACE * len(vocab))
        pesos[w] = round(max(-RECORTE, min(RECORTE, math.log(p1 / p0))), 3)

    lineas = [
        "// Modelo Naive Bayes multinomial (spam vs. mensaje legítimo) del formulario de contacto.",
        "// Generado por scripts/entrenar-modelo.py (corpus breve de ejemplos en español).",
        "// sesgo = log P(spam) - log P(legítimo); pesos = log P(palabra | spam) - log P(palabra | legítimo).",
        "// Pesos con suavizado de Laplace y recorte ±4. Sin dependencias ni servicios externos.",
        "export const MODELO = {",
        f"  sesgo: {round(sesgo, 4)},",
        "  pesos: {",
    ]
    for w in vocab:
        lineas.append(f"    {w}: {pesos[w]},")
    lineas += ["  },", "};", ""]
    with open(DESTINO, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lineas))
    print(f"Modelo escrito en {DESTINO}: {len(docs)} ejemplos, {len(vocab)} palabras, sesgo={sesgo:.3f}")


if __name__ == "__main__":
    main()
