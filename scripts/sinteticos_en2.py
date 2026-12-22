# Synthetic English templates (part 2: spam, inappropriate messages and nonsense).

SPAM_EN = {
    "saludos": [
        "Hello", "Hi", "Dear customer", "Dear user", "Attention", "Hi friend",
        "Good day", "Dear account holder", "URGENT", "",
    ],
    "cierres": [
        "Click here to claim your prize now.", "Reply to this message urgently.",
        "Contact us on WhatsApp today.", "Offer valid today only.",
        "Don't miss this opportunity.", "Join our VIP group now.",
        "Visit the link before it expires.", "Message us on Telegram.",
        "Limited spots, register today.", "Click the link to confirm your details.",
    ],
    "slots": {
        "n": ["500", "1000", "2000", "3000", "5000", "10000", "50000", "100000"],
        "porcentaje": ["5", "10", "15", "20", "30", "50", "100", "500"],
        "precio": ["1.95", "2.50", "3.99", "9.90", "19.95", "49.99"],
        "dias": ["24 hours", "48 hours", "3 days", "7 days", "one week", "15 days"],
        "banco": ["Chase", "Bank of America", "Wells Fargo", "Citibank", "Barclays", "HSBC", "Santander", "BBVA"],
        "url": ["bit.ly/free-prize", "secure-verify-now.net", "account-check.com", "vip-invest.org", "express-offers.biz", "claim-reward.top", "crypto-promo.xyz"],
        "descuento": ["10", "20", "30", "50", "70"],
        "nombre": ["John", "Sarah", "Michael", "Emma", "David", "Laura", "James", "Anna"],
    },
    "cuerpos": [
        "Congratulations! You have been selected to receive a prize of ${n}. Claim your prize here: {url}.",
        "Your number has won our international lottery of ${n}. To collect it, simply confirm your bank details.",
        "A distant relative has left you an inheritance of ${n} and we need your details to transfer the funds.",
        "Your {banco} account has been locked for security reasons. Verify your identity at {url} within 24 hours.",
        "A fraudulent charge of ${precio} has been detected on your card. Click the link to cancel it: {url}.",
        "Your parcel is being held at customs. Pay ${precio} to receive it today.",
        "Your password expires today. Click here to update it or you will lose access to your account.",
        "FINAL NOTICE: your account will be suspended within 24 hours unless you confirm your details at {url}.",
        "Invest in cryptocurrency and earn a guaranteed {porcentaje}% monthly with zero risk. Join our VIP Telegram group.",
        "Multiply your money with Bitcoin in {dias}. Guaranteed {porcentaje}% return, start with just ${n}.",
        "Secure forex investment with daily returns of {porcentaje}%. No experience needed, start today with little capital.",
        "Earn ${n} per day from home with our automatic affiliate system. Limited spots available.",
        "Work from home using only your phone. Unlimited passive income up to ${n} per month, sign up now.",
        "Hi friend, I can offer you an easy online job: earn ${n} a month with no experience.",
        "Fast loans with no collateral or payslip. Reply on WhatsApp within 5 minutes, no hidden fees.",
        "We approve personal loans instantly even with bad credit. Apply via Telegram.",
        "Online pharmacy without prescription: viagra, cialis and other medications at a discount. Discreet fast shipping.",
        "Lose {n} pounds in {dias} with this miracle supplement. No diet or exercise, guaranteed results.",
        "Online casino with a no-deposit welcome bonus and {porcentaje} free spins. Register now.",
        "Sports betting with guaranteed odds and bonuses up to ${n}. Click and bet now.",
        "Buy real Instagram followers and cheap likes. Instant guaranteed delivery, from ${precio}.",
        "Get thousands of visitors to your website with our guaranteed traffic. Special price for new customers.",
        "Buy cheap YouTube views and subscribers, delivered within {dias}.",
        "We offer account hacking and data recovery services. Contact us on Telegram.",
        "Download our free mobile spy software. Limited-time offer.",
        "Exclusive offer: branded shoes and clothes up to {porcentaje}% off. Enter now at {url}.",
        "Limited offer: discount on viagra online without prescription, discreet shipping in {dias}.",
        "Exclusive iPhone giveaway: click the link and claim your gift before it ends.",
        "Congratulations, selected customer. Access your free prize by claiming the link: {url}.",
        "Hi, I'm an international recruiter with a very well-paid remote job offer, message me on Telegram.",
        "Remote job abroad: we provide a visa and a salary of ${n}. We only need your bank details.",
        "Earn easy money from home with cryptocurrency, visit our website and claim your bonus.",
        "I want to buy your website, I pay in crypto, reply fast.",
        "We offer cheap SEO and quality backlinks for your website. Contact us now.",
        "Hi, I'm from a digital marketing agency and we can multiply your sales with our secret formula.",
        "We buy your customer database, we pay cash, reply soon.",
        "Attention! You have been selected to enter an exclusive travel contest around the world.",
        "Your ${n} gift card is ready to claim. You only need to pay a ${precio} processing fee.",
        "Download this free app and earn ${n} a year. It's not a scam, we guarantee it!",
    ],
    "extras": [
        "MAKE ${n} A MONTH FROM HOME! Limited spots, click {url} and register now!!!",
        "Congratulations!!! You have won an iPhone and ${n}. Claim your gift at {url} before it expires.",
        "URGENT: your {banco} account will be closed. Confirm your identity here: {url}.",
        "Invest ${n} in cryptocurrency and receive a guaranteed {porcentaje}% daily profit.",
        "Need cash? Instant loan with no collateral, no paperwork and no interest. Message us on WhatsApp.",
        "Exclusive offer for you: {descuento}% off prescription-free medication. Discreet shipping.",
    ],
}

INAPROPIADO_EN = {
    "saludos": [
        "Hey", "Listen", "Look", "Hi", "You", "Oi", "Hi Javier", "Hello", "",
    ],
    "cierres": [
        "Close your website and do something else.", "You're useless at this.", "You're pathetic.",
        "I hope everything goes wrong for you.", "Don't ever message me again.", "You make me sick.",
        "Get lost.", "Go to hell.", "What an embarrassment you are.", "You're a disgrace.",
    ],
    "slots": {
        "insulto": [
            "idiot", "moron", "asshole", "bastard", "clown", "loser", "pathetic jerk",
            "parasite", "fraud", "scumbag", "disgusting creep", "hypocrite", "waste of space",
            "piece of shit", "dumb fuck", "worthless prick",
        ],
        "palabrota": ["shit", "crap", "fuck", "bullshit", "garbage", "trash", "ass", "piss"],
        "amenaza": [
            "make your life hell", "report you for fraud", "boycott your website",
            "tell everyone what a scammer you are", "beat you up", "ruin your business",
            "make you regret this", "publish your personal data", "break your face",
        ],
        "grupo": [
            "people like you", "your kind", "immigrants", "women", "young people today",
            "arrogant show-offs", "foreigners",
        ],
        "comentario": [
            "see your tits", "send me nude photos", "do things to you in bed",
            "get your number for something intimate", "sleep with you", "hook up with you",
        ],
        "nombre": ["Laura", "Carlos", "Marta", "Pablo", "Lucy", "Sergio", "Elena", "David"],
    },
    "cuerpos": [
        "you're an {insulto}, your website is {palabrota} and you're pathetic.",
        "what a {palabrota} portfolio, any beginner could do better than you, {insulto}.",
        "close this website and do something else, {insulto}, you're completely worthless.",
        "I'm going to {amenaza} if you don't answer me, {insulto}.",
        "{grupo} should get out of this country, we don't want you here.",
        "you make me sick, {insulto}. Don't ever message me again.",
        "you're an {insulto} and a fraud. Your work is {palabrota}.",
        "the nerve of you, {insulto}. You think you're better than everyone and you're worthless.",
        "I'd love it if you sent me intimate photos, babe. Can I see your tits?",
        "I want to {comentario}, are you up for it? Don't be uptight.",
        "I'm writing just to tell you that you're an {insulto} and I hope you get fired tomorrow.",
        "your portfolio looks like it was made by a five-year-old. What a {palabrota} design, {insulto}.",
        "you know nothing about data, {insulto}. You're embarrassing.",
        "if you post anything like that again I'm going to {amenaza}. I mean it.",
        "women shouldn't be in these jobs, go back to the kitchen.",
        "fuck your {palabrota} website and your family, {insulto}.",
        "you're the worst thing I've seen in a long time, {insulto}. I hope you disappear.",
        "why don't you shut up already, {insulto}? You add nothing.",
        "son of a {palabrota}, you're not an analyst, you're a snake oil salesman.",
        "I'd like to {comentario} with you at the office, {nombre}. Don't take it the wrong way.",
        "you're a {palabrota} person and your website is trash. End of message.",
        "stop giving talks, {insulto}, it's embarrassing to watch.",
        "I'm going to {amenaza} for publishing that garbage about my company.",
        "what a {palabrota} piece of work, give back your degree, they gave it to you for free.",
        "I really want to {amenaza}, maybe that will teach you some respect.",
        "people of your race are all the same, {insulto}.",
    ],
    "extras": [
        "You're an {insulto} and your website is {palabrota}. You're good for nothing.",
        "What a {palabrota} person you are! I hope everything goes terribly for you.",
        "I'd like to {comentario}, what do you think?",
        "I'm going to {amenaza} unless you delete that post.",
        "{grupo} don't belong here, go back to your own country.",
        "{nombre}, you're a {palabrota} professional and a terrible person.",
    ],
}

_PALABRAS_SUELTAS_EN = [
    "table", "chair", "lamp", "car", "rain", "window", "tuesday", "yellow",
    "sing", "fridge", "shoe", "mountain", "quickly", "blue", "bread", "cloud",
    "scissors", "road", "clock", "stone", "forest", "spoon", "morning", "train",
    "mirror", "bottle", "garden", "winter", "paper", "ball", "mouse", "suitcase",
]

_TECLADO_EN = [
    "asdasd", "qwerty", "xdxd", "asdfasdf", "jjjj", "zxcvbn", "qweqwe", "sdfgsdfg",
    "asdf", "fghj", "poiuyt", "mnbvc", "wasd", "lkjh", "qwrt", "xcvb", "lorem", "ipsum",
]


def procedural_sinsentido_en(rng):
    modo = rng.randrange(6)
    if modo == 0:
        piezas = rng.sample(_TECLADO_EN, rng.randint(2, 4))
        return " ".join(piezas) + rng.choice(["", "???", "!!", " xd", " lol"])
    if modo == 1:
        letra = rng.choice("abcdfghjklmnpqrstvwxyz")
        palabra = letra * rng.randint(8, 22)
        return rng.choice([palabra, f"{palabra} {rng.choice(_TECLADO_EN)}"])
    if modo == 2:
        n = rng.randint(4, 9)
        return " ".join(rng.choice(_PALABRAS_SUELTAS_EN) for _ in range(n)).capitalize() + rng.choice([".", "", "?", "..."])
    if modo == 3:
        inicios = [
            "Hi Javier, I'm writing because", "Hello, I wanted to ask about",
            "Hi, I'd like to know if", "Good morning, I am", "I'm reaching out about the",
            "Quick question about", "Hi, I need", "Hello, a question about",
            "I'm getting in touch to", "Hi, I wanted to tell you that",
        ]
        finales = ["", " the", " a", " an", " of", " that", " and", " for", " about", " with", " to"]
        return rng.choice(inicios) + " " + rng.choice(finales)
    if modo == 4:
        return rng.choice([
            "?????", "....", "1234567890", "!!!!!!!", "--- --- ---", "???!!!???",
            "hahahahahahahaha", "haha haha haha haha", "ok ok ok ok ok", "no no no no no",
            "yes yes yes yes yes", "aaaaa aaaaa aaaaa", ".... .... ....", "123 456 789",
            "xd xd xd xd xd", "?!?!?!?!?!", "@@@@ ####", "0000000000", "lorem ipsum dolor sit amet",
        ])
    silabas = ["ba", "que", "lo", "mi", "tra", "zo", "pe", "ne", "cu", "ri", "fa", "to", "gu", "sa", "di", "wo"]
    return "".join(rng.choice(silabas) for _ in range(rng.randint(6, 14)))


SINSENTIDO_EN = {
    "saludos": ["", "", "", "", "Hi", "Hello", "Hey"],
    "cierres": ["", "", "", "", "...", "???"],
    "peso_procedural": 0.62,
    "procedural": procedural_sinsentido_en,
    "slots": {
        "nombre": ["Laura", "Carlos", "Marta", "Pablo", "Lucy", "Sergio", "Elena", "David", "Anna", "Javier"],
        "cosa": ["something", "that thing", "what we discussed", "it", "a question", "the project", "the stuff from before"],
        "palabra": _PALABRAS_SUELTAS_EN,
    },
    "cuerpos": [
        "hi", "hello", "hi javier", "I want information", "information", "quote",
        "contact", "a question", "I have a question", "I need to talk to you",
        "hi, are you there?", "hello, quick question", "hi, I'm {nombre}",
        "I'm writing about {cosa}", "I wanted to ask about {cosa}", "a question about {cosa}",
        "hi, I wanted to tell you about {cosa}", "I need {cosa}", "it's about {cosa}",
        "hi, I'd like to talk about {cosa}", "good morning, a question about {cosa}",
    ],
    "extras": [
        "Hi Javier, I'm writing because", "Hello, I wanted to ask you something",
        "Hi, I'd like to know if", "Good morning, I'm {nombre} and", "I'm reaching out about the other day",
        "Hi, do you have a moment?", "Hello, quick question", "Hi, I need help with",
        "I'm writing to ask", "Hi, I wanted to ask you something",
        "Hello, can you tell me something about", "Hi, are you available?",
        "Ok", "Yes", "No", "Sure", "Hi?", "Hello?", "Yeah", "Not sure", "Perfect",
        "Hi, quick question", "Hello, I'm writing about {cosa}",
        "Hi, I have a question", "Hey, hi", "Contact", "More information",
        "Hi, I wanted to talk to you", "Hello, I need information about {cosa}",
        "Hi, can we talk?", "Good afternoon, a question",
    ],
}
