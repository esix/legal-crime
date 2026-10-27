// The game's text: the messages of its string table (CStringTable), in 37 groups. Each message is
// [English, Spanish, Russian]; the game shows Russian (language 2). null: the message has no text in that language.
// Extracted from the original's tables at 0x49201c..0x49ebcc (12 bytes per message: three char*).
// One message: its [English, Spanish, Russian] texts.
export type GameTextMessage = [string | null, string | null, string | null];
export const GAME_TEXT: GameTextMessage[][] = [
    [   // group 0
        ["Welcome to Byte Enchanters gamers heaven!", "¡Bienvenidos al Paraiso del Jugador de Byte Enchanters!", "Добро пожаловать в Чикаго!"],   // 0
        ["BadgerNet: We're fast, so you can tame the Internet", "BadgerNet: Somos rápidos, así puedes abarcar InterNet", "Большой Джим Колосимо передает вам привет!"],   // 1
        ["Remember check regularly that you have latest version!", "Recuerda comprobar regularmente que tienes la última versión", "Джонни Торрио непобедим!"],   // 2
        ["Read latest news. Legal Crime Bulletin Board: http://crime.warzone.com/lcbbs !", "Lee las últimas noticias. El Tablón de Anuncios de Legal Crime: http://crime.warzone.com/lcbbs", "Читайте последние новости о битвах за контроль над городом и ходе бутлегерской войны по адресу www.capone.ru!"],   // 3
        ["Visit our web site! http://www.byteenchanters.net (U.S.), http://www.byteenchanters.com (Finland) or http://crime.warzone.com (U.S)", "Visita nuestra sede Web: http://www.byteenchaners.net (USA), http://www.byteenchanters.com (Finlandia) o http://crime.warzone.com (USA), http://www.cronis.com/x/lc (Hispano)", "Не забудьте заглянуть к нам в гости по адресу www.1c.ru, www.snowball.ru или www.byteenchanters.com!"],   // 4
        ["Try Legal Crime at Warzone", "Prueba Legal Crime en WarZone", "Обменяться впечатлениями с другими мафиози «Дона Капоне» вы можете в конференции по адресу www.capone.ru!"],   // 5
        ["Legal Crime rock's!", "¡Legal Crime mola!", "(Босс, как насчет пары магазинов в центре города?)"],   // 6
        ["Police cars look good!", "Los coches de la poli están bién", "Следите за своей спортивной формой -- не забывайте регулярно тренироваться!"],   // 7
    ],
    [   // group 1
        ["Lesson 1 : Extortion", "Lección 1: Extorsión", null],   // 0
        ["It's tough doing business in 1920s Chicago. To survive, small businesses", "Es duro hacer negocios en el chicago de los años 20. Para sobrevivir, los negocios", null],   // 1
        ["need protection. Expand your crime family - reach out to those poor", "pequeños necesitan protección. Expande tu familia de crimen - alcanza a esos", null],   // 2
        ["little businesses... and EARN... Remind them that there's no such thing", "pobres pequeños negocios .. y GANA ... Recuerda que no hay nada como una", null],   // 3
        ["as a free lunch!", "buena comida cuando es gratis", null],   // 4
        ["To raise your income to $500,000.", "Elevar tus ingresos a $500,000.", null],   // 5
        ["Lesson 2 : An Intruder", "Lección 2: Un Intruso", null],   // 6
        ["You’re doing fine until you try to cross the river. Another organization", "Lo estás haciendo bién, hasta que has intentado cruzar el rio. Otra organización", null],   // 7
        ["is doing business over there! Eliminate its henchmen, destroy its rackets,", "hace negocio allí. Elimínales, destruye sus negocios,", null],   // 8
        ["demolish its HQ, take its leader for a one-way ride... This is your city !", "derrumba su Cuartel General. Lleva a su líder a dar un paseo... Esta es tu ciudad!", null],   // 9
        ["To eliminate the competing organization.", "Eliminar a la organización de la competencia.", null],   // 10
        ["Lesson 3 : Bribing the Army", "Lección 3: Sobornar al ejército", null],   // 11
        ["Thugs specialize in terrifying businessmen... Big, ugly, mean and", "Los Matones se especializan en aterrorizar a los comerciantes... Grandes, feos y", null],   // 12
        ["armed with baseball bats, honest citizens are easy meat. But when it", "decididos armados con bates de baseball, los ciudadanos honestos son carne", null],   // 13
        ["comes to battles with other mobs, you’re going to need a higher level", "fácil. Pero cuando se trata de pelear con otros gangsters, necesitarás un nivel", null],   // 14
        ["of efficiency. There’s a big pool of poorly-paid army officers itching", "más alto de eficiencia. Hay una gran pozo de mal pagados funcionarios del", null],   // 15
        ["to jump on board your operation...", "ejército que te ayudarán en tu operación...", null],   // 16
        ["Bribe the army to find and recruit a sniper.", "Soborna al ejército para entrenar y reclutar un tirador.", null],   // 17
        ["Lesson 4 : A Rival", "Lección 4: Un Rival", null],   // 18
        ["You’re not alone in the city. There’s a competing organization ...", "No estás sólo en la ciudad. Hay una organización competidora...", null],   // 19
        ["Find it, eliminate its employees, destroy its rackets, demolish its HQ,", "Encuéntrala, elimina a sus empleados, destruye sus negocios, derrumba su cuartel", null],   // 20
        ["take its leader for a one-way ride... This is your city !", "general, llevate a su lider a dar un paseo... Esta es tu ciudad", null],   // 21
        ["To eliminate the competing organization.", "Eliminar al a organización de la competencia.", null],   // 22
        ["Lesson 5 : Racketeering", "Lección 5: Negocios Ilegales", null],   // 23
        ["Extortion only brings you pocket money. To become a major player,", "La extorsión sólamente proporciona calderilla. Para convertirte en un jugador", null],   // 24
        ["you’ll have to get more, faster... And the answer is rackets...", "de verdad, tendrás que obtener más.. más rápido.. Y la respuesta son negocios", null],   // 25
        ["Only losers obey the law !", "prohibidos... Sólo los perdedores obedecen la ley", null],   // 26
        ["To win a 10% market share in one field of business.", "Obtener un 10% de cuota de mercado en un tipo de negocio.", null],   // 27
        ["Lesson 6 : An External Threat", "Lección 6: Una Amenaza Externa", null],   // 28
        ["You’re not alone in the city. There’s a competing organization ...", "No estás solo en la ciudad. Hay una organización competidora ...", null],   // 29
        ["Find it, eliminate its employees, destroy its rackets, demolish its HQ,", "Encuéntrala, elimina a sus empleados, destruye sus negocios, derriba su CG,", null],   // 30
        ["take its leader for a one-way ride... This is your city !", "lleva a su lider a dar un paseo... Esta es tu ciudad", null],   // 31
        ["To eliminate the competing organization.", "Eliminar a la organización competidora.", null],   // 32
        ["Lesson 7 : Expand towards the City Center", "Lección 7: Expandirse al centro de la ciudad", null],   // 33
        ["Chicago has the best police money can buy. Bribe them and move out", "Chicago tiene la mejor policía que el dinero puede comprar. Sobórnales y", null],   // 34
        ["of the slums towards the better areas.", "muévete de los barrios a mejores áreas.", null],   // 35
        ["To set up a racket in the city center.", "Montar un negocio en el centro de la ciudad.", null],   // 36
        ["Lesson 8 : Mob War", "Lección 8: Guerra de Matones", null],   // 37
        ["You’re not alone in the city. There’s a competing organization ...", "No estás solo en la ciudad. Hay una organización competidora...", null],   // 38
        ["Find it, eliminate its employees, destroy its rackets, demolish its HQ,", "Encuéntrala, elimina a sus empleados, destruye sus negocios, derriba su CG,", null],   // 39
        ["take its leader for a one-way ride... This is your city !", "lleva a su líder a dar un paseo... Esta es tu ciudad.", null],   // 40
        ["To eliminate the competing organization.", "Eliminar a la organización competidora.", null],   // 41
        ["Lesson 9 : No Money", "Lección 9: Sin Dinero", null],   // 42
        ["Times are tough. You have not managed to gather any capital for your", "Los tiempos son duros. No has podido obtener ningún capital para tus", null],   // 43
        ["investments. You have to start from the bottom. The game starts with $0,", "inversiones. Tendrás que empezar desde abajo. El juego empieza con $0,", null],   // 44
        ["so you must keep an eye on your funds at all times.", "así que tendrás que echar un ojo a tus fondos, todo el tiempo.", null],   // 45
        ["Licenced version only !!", "Sólo versión Registrada !!", null],   // 46
        ["http://www.byteenchanters.net/sales.html", "http://www.cronis.com/x/lc/ventas.html", null],   // 47
        ["To eliminate the competing organization.", "Eliminar a la organización de la competencia.", null],   // 48
        ["Lesson 10 : Rusher War", "Lección 10: Ataque rápido", null],   // 49
        ["Peace between the mob gangs is gone. They attack each other viciously", "La paz entre las bandas de gangsters se ha acabado. Se atacan unos a otros", null],   // 50
        ["from the very beginning. Gangsters have no free time, and their leaders", "maliciosamente desde el principio. Los gangsters no tienen tiempo libre,", null],   // 51
        ["have even less.", "y sus líderes tienen aún menos.", null],   // 52
        ["Licenced version only !!", "Sólo versión registrada !!", null],   // 53
        ["http://www.byteenchanters.net/sales.html", "http://www.cronis.com/x/lc/ventas.html", null],   // 54
        ["To eliminate the competing organization.", "Eliminar a la organización de la competencia.", null],   // 55
        ["Lesson 11 : Free Map", "Lección 11: Mapa Libre", null],   // 56
        ["All cities are not alike. You may try to conquer the underworld of", "Todas las ciudades no son iguales. Deberás intentar conquistar los suburbios de", null],   // 57
        ["other cities, too. In this scenario you may choose the map on which fight", "otras ciudades, también. En este escenario podrás escojer en qué mapa pelear", null],   // 58
        ["the computer.", "contra el ordenador.", null],   // 59
        ["Licenced version only !!", "Sólo versión Registrada !!", null],   // 60
        ["http://www.byteenchanters.net/sales.html", "http://www.cronis.com/x/lc/ventas.html", null],   // 61
        ["To eliminate the competing organization.", "Eliminar a la organización competidora.", null],   // 62
    ],
    [   // group 2
        ["Error", "Error", "Проделки конкурентов..."],   // 0
    ],
    [   // group 3
        ["Music", "Música", null],   // 0
        ["Voices", "Voces", null],   // 1
        ["Sound Effects", "Efectos Sonoros", null],   // 2
        ["Graphics Assistant", "Asistente de Gráficos", null],   // 3
        ["Quality Assurance", "Garantía de Calidad", null],   // 4
        ["Spanish Version", "Versión Española", null],   // 5
    ],
    [   // group 4
        ["This version is expired!", "Esta versión ha expirado", null],   // 0
        ["This is a beta version!", "Esta es una versión BETA", null],   // 1
    ],
    [   // group 5
        ["Game initializing!", "Iniciando Juego", "Собираем гангстеров..."],   // 0
        ["Thug", "Matón", "Вышибала"],   // 1
        ["Pistol man", "Pistolero", "Стрелок"],   // 2
        ["Thompson man", "Hombre Thomson", "Гробовщик"],   // 3
        ["Terrorist", "Terrorista", "Террорист"],   // 4
        ["Sniper", "Tirador", "Снайпер"],   // 5
        ["Collector", "Recaudador", "Курьер"],   // 6
        ["Cadillac", "Cadillac", "Кадиллак"],   // 7
        ["Shotgun man", "Recortada", "Налетчик"],   // 8
        ["Hit man", "Asesino", "Киллер"],   // 9
        ["Thief", "Ladrón", "Вор"],   // 10
        ["Unknown", "Desconocido", "Данные отсутствуют"],   // 11
        [" (Disguised)", " (Camuflado)", " (скрытый)"],   // 12
        ["Sergeant", "Sargento", "Сержант"],   // 13
        ["Unkonwn", "Desconocido", "Данные отсутствуют"],   // 14
        ["Legal/Slum", "Legal/Barrios Bajos", "Окраина"],   // 15
        ["Legal/Middle class", "Legal/Clase Media", "Средний класс"],   // 16
        ["Legal/Center", "Legal/Center", "Центр"],   // 17
        ["Legal", "Legal", "Легальный"],   // 18
        ["Bootlegging", "Contrabando", "Бутлегерство"],   // 19
        ["Entertainment", "Entretenimiento", "Развлечения"],   // 20
        ["Gambling", "Juego", "Игорный бизнес"],   // 21
        ["Troubleshooting", "Crimen Organizado", "Решение проблем"],   // 22
        ["Support", "Soporte", "Поддержка"],   // 23
        ["Unknown", "Desconocido", "Данные отсутствуют"],   // 24
        ["Headquarters", "Cuartel General", "База"],   // 25
        ["Extort: %3.0f%%", "Extorsionar: %3.0f%%", "Выбивание денег: %3.0f%%"],   // 26
        ["Bootlegging: %3.0f%%", "Contrabando: %3.0f%%", "Бутлегерство: %3.0f%%"],   // 27
        ["Entertainment: %3.0f%%", "Entretenimiento: %3.0f%%", "Развлечения: %3.0f%%"],   // 28
        ["Gambling: %3.0f%%", "Juego: %3.0f%%", "Игорный бизнес: %3.0f%%"],   // 29
        ["Troubleshooting: %3.0f%%", "Crimen Organizado: %3.0f%%", "Решение проблем: %3.0f%%"],   // 30
        ["Headquarters", "Cuartel General", "База"],   // 31
        ["Headquarters", "Cuartel General", "База"],   // 32
        ["Salary: $%s", "Salario: $%s", "Зарплата: $%s"],   // 33
        ["Income: $%s", "Ingresos: $%s", "Доход: $%s"],   // 34
        ["Uncollected: $%s", "Sin Recaudar: $%s", "Не собрано: $%s"],   // 35
        ["Market share: %3.0f%%", "Cuota Mercado: %3.0f%%", "Доля на рынке: %3.0f%%"],   // 36
        ["Money carried: $%s", "Dinero Maletín: $%s", "Несет денег: $%s"],   // 37
        ["Money carried: $%s", "Dinero Maletín: $%s", "Несет денег: $%s"],   // 38
        ["Owner: %s", "Propietario: %s", "Хозяин: %s"],   // 39
        ["Attack %s", "Atacar %s", "Атаковать"],   // 40
        ["Extort %s", "Extorsionar %s", "Выбить деньги"],   // 41
        ["Attack %s", "Atacar %s", "Атаковать"],   // 42
        ["Extort %s", "Extorsionar %s", "Выбить деньги"],   // 43
        ["Destroy %s", "Destruir %s", "Уничтожить"],   // 44
        ["Attack %s", "Atacar %s", "Атаковать"],   // 45
        ["Extort %s", "Extorsionar %s", "Выбить деньги"],   // 46
        ["Attack %s", "Atacar %s", "Атаковать"],   // 47
        ["Extort %s", "Extorsionar %s", "Выбить деньги"],   // 48
        ["Destroy %s", "Destruir %s", "Уничтожить"],   // 49
        ["Attack %s", "Atacar %s", "Атаковать"],   // 50
        ["Extort %s", "Extorsionar %s", "Выбить деньги"],   // 51
        ["Attack %s", "Atacar %s", "Атаковать"],   // 52
        ["Extort %s", "Extorsionar %s", "Выбить деньги"],   // 53
        ["Destroy %s", "Destruir %s", "Уничтожить"],   // 54
        ["Attack %s", "Atacar %s", "Атаковать"],   // 55
        ["Attack %s", "Atacar %s", "Атаковать"],   // 56
        ["Attack %s", "Atacar %s", "Атаковать"],   // 57
        ["Terminate %s", "Terminar %s", "Уничтожить"],   // 58
        ["Attack %s", "Atacar %s", "Атаковать"],   // 59
        ["Attack %s", "Atacar %s", "Атаковать"],   // 60
        ["Attack %s", "Atacar %s", "Атаковать"],   // 61
        ["Terminate %s", "Terminar %s", "Уничтожить"],   // 62
        ["%1.0f%% of income goes to savings", "%1.0f%% de ingresos va a los ahorros", "%1.0f%% дохода остается у вас"],   // 63
        ["%1.0f%% of income is used to bribe army", "%1.0f%% de ingresos para sobornar ejército", "%1.0f%% дохода идет на подкуп армии"],   // 64
        ["Army own %1.0f points worth of favour", "El Ejército te debe %1.0f puntos de favor", "Степень влияния в армии: %1.0f"],   // 65
        ["Army own %1.0f point worth of favour", "El Ejército te debe %1.0f puntos de favor", "Степень влияния в армии: %1.0f"],   // 66
        ["%1.0f%% of income is used to bribe FBI", "%1.0f%% de ingresos para sobornar FBI", "%1.0f%% дохода идет на подкуп ФБР"],   // 67
        ["FBI own %1.0f points worth of favour", "El FBI te debe %1.0f puntos de favor", "Степень влияния в ФБР: %1.0f"],   // 68
        ["FBI own %1.0f point worth of favour", "El FBI te debe %1.0f puntos de favor", "Степень влияния в ФБР: %1.0f"],   // 69
        ["%1.0f%% of income is used to bribe politician", "%1.0f%% de ingresos para sobornar políticos", "%1.0f%% дохода идет на подкуп Сената"],   // 70
        ["Politician own %1.0f points worth of favour", "Los Políticos te debe %1.0f puntos de favor", "Степень влияния в Сенате: %1.0f"],   // 71
        ["Politician own %1.0f point worth of favour", "Los Políticos te debe %1.0f puntos de favor", "Степень влияния в Сенате: %1.0f"],   // 72
        ["%1.0f%% of income is used to bribe police", "%1.0f%% de ingresos para sobornar policía", "%1.0f%% дохода идет на подкуп полиции"],   // 73
        ["Police own %1.0f points worth of favour", "La Policía te debe %1.0f puntos de favor", "Степень влияния в полиции: %1.0f"],   // 74
        ["Police own %1.0f point worth of favour", "La Policía te debe %1.0f puntos de favor", "Степень влияния в полиции: %1.0f"],   // 75
        ["Message:", "Mensaje:", "Сообщение:"],   // 76
        ["Message (enter):", "Mensaje (entrar):", "Сообщение:"],   // 77
        ["Message (F9):", "Mensaje (F9):", "Сообщение (F9):"],   // 78
        ["Message (F11):", "Mensaje (F11):", "Сообщение (F11):"],   // 79
        ["Message (F12):", "Mensaje (F12):", "Сообщение (F12):"],   // 80
        ["Waiting player!", "Esperando Jugador", "Ждем игрока!"],   // 81
        ["Exit game", "Salir del Juego", "Покинуть игру"],   // 82
        ["Exit game!", "Salir", "Покинуть игру"],   // 83
        ["   ** Are you sure? **", "   ** ¿Estás seguro? **", "   ** Вы уверены? **"],   // 84
        ["Tip of the Lesson", "Truco de la lección", "Полезный совет"],   // 85
        ["Tip", "Truco", "Полезный совет"],   // 86
        ["Godfather", "Godfather", "Дон"],   // 87
    ],
    [   // group 6
        ["Message:", "Mensaje:", "Сообщение:"],   // 0
    ],
    [   // group 7
        ["OK", "OK", "OK"],   // 0
        ["OK", "OK", "OK"],   // 1
        ["Cancel", "Cancelar", "Вернуться"],   // 2
    ],
    [   // group 8
        ["Yes", "Si", "Да"],   // 0
        ["No", "No", "Нет"],   // 1
        ["%s (demo)", "%s (demo)", "%s (демо)"],   // 2
        ["Unknown", "Desconocido", "Нет данных"],   // 3
        ["None", "Ninguno", "---"],   // 4
        ["None", "Ninguno", "---"],   // 5
        ["Neah, leaving!", "Nah.. me voy", "---"],   // 6
        ["Neah, leaving!", "Nah.. me voy", "---"],   // 7
        ["Info", "Info", "---"],   // 8
        ["You were kicked out from game!", "Has sido expulsado del juego", "Вас исключили из игры."],   // 9
        ["Click OK to return to game list", "Pulsa OK para volver al listado de juegos", "Нажмите на ОК, чтобы вернуться к спиcку игр!"],   // 10
        ["Neah, leaving!", "Nah.. me voy", "---"],   // 11
        ["Neah, leaving!", "Nah.. me voy", "---"],   // 12
        ["Info", "Info", "---"],   // 13
        ["You can't join game. Maximum", "No puedes entrar al juego. Máximo", "Вы не можете присоединиться к этой игре --"],   // 14
        ["player amount exceeded!", "número de jugadores excedido", "в ней уже участвует максимальное количество игроков."],   // 15
        ["Click OK to return to game list!", "Pulsa OK para volver al listado de juegos", "Нажмите на ОК, чтобы вернуться к спику игр!"],   // 16
        ["Error", "Error", "Ошибка!"],   // 17
        ["Problem with list server!", "Problema con el servidor de listado", "Проблема с основным сервером."],   // 18
        ["Can't get game's ip address!", "No se encuentra la dirección ip del juego", "Не удается получить IP-адрес игры."],   // 19
        ["Click OK to return to game list", "Pulsa OK para volver al listado de juegos", "Нажмите на ОК, чтобы вернуться к спику игр!"],   // 20
        ["Error", "Error", "Ошибка!"],   // 21
        ["Can't get connection to game!", "No hay conexión al juego", "Не удается установить связь с остальными игроками."],   // 22
        ["Click OK to return to game list", "Pulsa OK para volver al listado de juegos", "Нажмите на ОК, чтобы вернуться к спику игр!"],   // 23
    ],
    [   // group 9
        ["Initializing screen. Please, wait!", "Iniciando pantalla. Por favor, espera", "Активируем систему..."],   // 0
        ["Unsolved!!", "No solucionado", "Ничья!"],   // 1
        ["I left game!", "Me marcho del juego", "Покинул игру!"],   // 2
        ["Error!", "Error!", "Ошибка!"],   // 3
        ["Couldn't start new game server!", "No se puede empezar juego", "Невозможно создать новый игровой сервер!"],   // 4
        ["Check your TCP/IP!", "Comprueba tu TCP/IP", "Проверьте ваши установки TCP/IP."],   // 5
        ["Server setup failed!", "Configuración de Servidor falla", "Ошибка при установке игрового сервера..."],   // 6
        ["Server setup failed!", "Configuración de Servidor falla", "Ошибка при установке игрового сервера..."],   // 7
        ["Server setup failed!", "Configuración de Servidor falla", "Ошибка при установке игрового сервера..."],   // 8
        ["Error!", "Error!", "Ошибка!"],   // 9
        ["You have been kicked from this game!", "Has sido expulsado del juego", "Вас исключили из игры."],   // 10
        ["You can't join again to this game within", "No puedes unirte otra vez a este juego", "Вы не сможете присоединиться к этой игре"],   // 11
        ["next ten minutes!", "Hasta 10 minutos", "в течение следующих 10 минут. :(=)"],   // 12
        ["Try another game!", "Intenta otro juego", "Попробуйте присоединиться к другой игре!"],   // 13
        ["Error!", "Error!", "Ошибка!"],   // 14
        ["Your game client and game starter's client are not", "Tu cliente del juego y el del que ha creado el juego", "Ваша версия игры"],   // 15
        ["compatible! Demo game can't join to server game(yellow)!", "No son compatibles. El juego Demo no puede unirse al servidor (amarillo)", "несовместима"],   // 16
        ["Use the same version of the game!", "Usa la misma versión del juego", "с данным сервером."],   // 17
        ["Compatible games are listed with yellow or green color!", "Los juegos compatibles se ven en amarillo o verde", "Совместимые с вашей версией игры показаны желтым и зеленым."],   // 18
        ["Get current version from our www server.", "obtén la versión actual de nuestro servidor www", "Чтобы получить последнюю версию игры, посетите наш сайт"],   // 19
        ["http://www.byteenchanters.net", "http://www.byteenchanters.net", "по адресу www.capone.ru!"],   // 20
        ["Error!", "Error!", "Ошибка!"],   // 21
        ["Target game in address %s do not answer!", "Juego de Destino en %s no responde", "Выбранная игра по адресу %s недоступна! :("],   // 22
        ["Try another game!", "Intenta otro Juego", "Попробуйте присоединиться к другой игре!"],   // 23
        ["Error!", "Error!", "Ошибка!"],   // 24
        ["Can't get game address!", "No hay dirección de juego", "Не удается получить адрес выбранной игры...."],   // 25
        ["Game list server might be busy!", "El servidor de listado estará ocupado", "Основной игровой сервер может быть временно недоступен."],   // 26
        ["Try another game!", "Intenta otro juego", "Попробуйте присоединиться к другой игре!"],   // 27
        ["Error!", "Error!", "Ошибка!"],   // 28
        ["Couldn't start new game server!", "No se ha podido empezar juego", "Не удается создать новый игровой сервер!"],   // 29
        ["Check your TCP/IP!", "Comprueba tu TCP/IP", "Проверьте ваши установки TCP/IP."],   // 30
        ["Game communication creation failed!", "Comunicación de creación falla", "Не удается инициализировать TCP/IP связь..."],   // 31
        ["Server setup failed!", "Configuración de servidor falla", "Ошибка при установке игрового сервера..."],   // 32
        ["New game display creation failed!", "Creación de nuevo juego falla", "Не удается инициализировать новую игру..."],   // 33
        ["Error!", "Error!", "Ошибка!"],   // 34
        ["Target game in address %s do not answer!", "Juego de Destino en %s no responde", "Выбранная игра по адресу %s недоступна. :("],   // 35
        ["Try another game!", "intenta otro Juego", "Попробуйте присоединиться к другой игре!"],   // 36
        ["Game Over!", "Final del Juego", "Игра окончена!"],   // 37
        ["Click OK to proceed!", "Pulsa OK para proceder", "Нажмите на ОК для продолжения..."],   // 38
        ["Error!", "Error!", "Ошибка!"],   // 39
        ["Selected game is deleted!", "El juego seleccionado está borrado", "Выбранная игра была удалена. :(=)"],   // 40
        ["Try another game!", "Intenta otro Juego", "Попробуйте присоединиться к другой игре!"],   // 41
        ["Error!", "Error!", "Ошибка!"],   // 42
        ["Your game version is too old!", "Tu versión del juego es demasiado vieja", "Ваша версия игры сильно устарела."],   // 43
        ["This version (%s) is not supported anymore!", "Esta versión (%s) no se admite más", "Версия %s больше не поддерживается! :)"],   // 44
        ["Your must update your game before you may play again", "Debes actualizar el juego antes de poder jugar", "Пожалуйста, используйте последнюю версию игры."],   // 45
        ["Get current version from our www server.", "Obtén la versión actual de nuestro servidor www", "Чтобы получить последнюю версию, посетите наш сайт"],   // 46
        ["http://www.byteenchanters.net", "http://www.byteenchanters.net", "по адресу www.capone.ru!"],   // 47
        ["Alert!", "Alerta", "Внимание!"],   // 48
        ["There is already instance of game which has", "Ya hay una instancia de este juego con", "В данный момент один из игроков уже использует"],   // 49
        ["same license number as you.", "óêàçàííûé âàìè ëèöåíçèîííûé íîìåð.", null],   // 50
        ["License permits only one instance of game.", "La licencia sólo permite una instancia del juego", "Один лицензионный номер может использоваться только одним игроком!"],   // 51
        ["Alert!", "Alerta", "Внимание!"],   // 52
        ["Your game license is invalid!", "La licencia no es valida", "Пожалуйста, проверьте введенный вами лицензионный номер."],   // 53
        ["Please, contact your license reseller.", "Por favor, contacte a su distribuidor.", "Если это сообщение снова появится после того, как вы"],   // 54
        ["Or our web site http://www.byteenchanters.net", "O nuestra web http://www.byteenchangers.net", "аккуратно введете полученный номер, обращайтесь за технической поддержкой по адресу support@capone.ru."],   // 55
        ["Alert!", "Alerta", "Внимание!"],   // 56
        ["Can't find your license!", "No encuentro la licencia", "Лицензионный номер не обнаружен."],   // 57
        ["Network game requires that you have obtained license.", "El juego en red requiere una licencia.", "Специальный лицензионный номер, необходимый для игры через"],   // 58
        ["Contact your reseller or sales@byteenchanters.com.", "Contacte a su distribuidor o sales@byteenchantes.com.", "Интернет, вы можете получить, написав по адресу register@capone.ru."],   // 59
        ["Alert!", "Alerta", "Внимание!"],   // 60
        ["Can't verify your license!", "No se puede verificar su licencia", "Не удается проверить ваш лицензионный номер."],   // 61
        ["Make sure that you have access to internet.", "Asegúrate que tienes acceso a InterNet", "Пожалуйста, проверьте ваш выход в Интернет."],   // 62
        ["Firewall may prevent also your access to our server.", "Un \"FireWall\" impedira que accedas a nuestro servidor.", "Убедитесь, что на вашем сервере не установлен режим \"firewall\"."],   // 63
        ["Check our web site http://www.byteenchanters.net", "Chequea nuestra web en http://www.byteenchanters.net", "Дополнительную информацию вы можете получить по адресу www.capone.ru."],   // 64
        ["Starting game! Building city! Please, wait!", "Comienza el Juego. Construyendo ciudad, espera", "Загружаем игру. Пожалуйста, подождите немного..."],   // 65
        ["Game starting! Building city! Please Wait!", "Comienza el Juego. Construyendo ciudad, espera", "Загружаем игру. Пожалуйста, подождите немного..."],   // 66
        ["Initializing single player game. Please, wait!", "Comenzando Juego Un Jugador, por favor espera", "Загружаем игру. Пожалуйста, подождите немного..."],   // 67
        ["-client option needs address!", "-olient opción de cliente necesita dirección", "опция -client требует указания адреса!"],   // 68
        ["-client option needs address!", "-olient opción de cliente necesita dirección", "опция -client требует указания адреса!"],   // 69
        ["-name option needs name!", "-name opción nombre necesita nombre", "опция -name требует указания имени!"],   // 70
        ["Initialization FAILED! Check lc.err file for detail!", "Inicialización FALLA! comprueba lc.err para más detalles", "Ошибка активации!"],   // 71
    ],
    [   // group 10
        ["For a license number contact http://www.byteenchanters.net ! Life time license $20 + tax.", "Para un número de licencias contacta http://www.cronis.com/x/lc ! Licencia para toda la vida", "Чтобы получить лицензионный номер, напишите, пожалуйста, на register@capone.ru."],   // 0
    ],
    [   // group 11
        ["Welcome to Legal Crime!", "Bienvenidos a Legal Crime!", "Добро пожаловать в Чикаго!"],   // 0
        ["Welcome to Legal Crime!", "Bienvenidos a Legal Crime!", "Добро пожаловать в Чикаго!"],   // 1
    ],
    [   // group 12
        ["Welcome to KALI game heaven!", "Bienvenidos al paraiso del jugador de KALI", "Добро пожаловать на сервер KALI!"],   // 0
        ["Welcome to Byte Enchanters game heaven!", "Bienvenidos al paraiso del jugador de Byte Enchanters", "Добро пожаловать в Чикаго!"],   // 1
        ["%s (demo)", "%s (demo)", "%s (демо)"],   // 2
        ["Unknown", "Desconocido", "---"],   // 3
        ["None", "Ninguno", "---"],   // 4
        ["None", "Ninguno", "---"],   // 5
        ["I don't create game!", "No creo Juego", "---"],   // 6
        ["Error!", "Error!", "Ошибка!"],   // 7
        ["Game list server doesn't answer!", "Servidor de Juegos no responde", "Не удается получить ответ от основного сервера..."],   // 8
        ["Click OK to return to game list", "Pulsa OK para regresar al servidor", "Нажмите на ОК, чтобы вернуться к списку текущих игр."],   // 9
    ],
    [   // group 13
        ["(locked)", "(cerrado)", "(установлено)"],   // 0
    ],
    [   // group 14
        ["Newbie", "Novato", "Небольшой"],   // 0
        ["Intermediate", "Intermedio", "Средний"],   // 1
        ["Any", "Cualquiera", "Любой"],   // 2
        ["Professional", "Profesional", "Высокий"],   // 3
        ["Ranked", "Ranked", "Профи"],   // 4
        ["Demo game", "Juego Demo", "Демо"],   // 5
        ["This game client is run local list server mode! Only local list server will be used.", "Este cliente de juego se ejecuta en modo lista local! Sólo se usará el servidor de lista local", "Клиент запущен в локальном режиме. Будет использован только локальный игровой сервер!"],   // 6
        ["%ld players online!", "%ld jugadores conectados", "Активных игроков: %ld"],   // 7
        ["%ld player online!", "%ld jugadores conectados", "Активных игроков: %ld"],   // 8
        ["Doing authentication!! Please wait!", "Autentificando! Por favor espera", "Устанавливаем связь..."],   // 9
        ["Trying another server!! Please wait!", "Intentando otro servidor!! Espera", "Пробуем подключиться к альтернативному серверу..."],   // 10
        ["Registering to server!! Please wait!", "Registrando con Servidor! Espera", "Регистрируемся на сервере..."],   // 11
        ["Searching servers!! Please wait!", "Buscando Servidores, por favor espera", "Ищем доступные сервера..."],   // 12
        ["Changing chat channel! Please wait!", "Cambiando Canal de Chat! Espera", "Меняем чат-канал..."],   // 13
        ["Deregistering chat channel! Please wait!", "Eliminando canal de chat! Espera", "Удаляем чат-канал..."],   // 14
        ["Error!", "Error!", "Ошибка!"],   // 15
        ["Game list server doesn't answer!", "Servidor de Listado no responde!", "Основной сервер не отвечает! :("],   // 16
        ["Press OK to return to main menu!", "Pulsa OK para regresar al menú principal", "Пожалуйста, нажмите OK, чтобы вернуться в основное меню."],   // 17
    ],
    [   // group 15
        ["Unknown", "Desconocido", "---"],   // 0
    ],
    [   // group 16
        ["Welcome to Legal Crime!", "Bienvenidos a Legal Crime", null],   // 0
        ["The first thing you must do is to generate sufficient income", "Lo primero que deberás hacer es generar ingresos", null],   // 1
        ["to pay your gangsters. Extortion is the key - look for", "suficientes para pagar a tus gangsters. La extorsión es la", null],   // 2
        ["buildings that have an 'Open' sign. When you’ve found one,", "clave - busca edificios que tiene el cartel \"Libre\". Cuando", null],   // 3
        ["select a gangster, click the Extort button and send him", "hayas encontrado uno, selecciona un gangster, pulsa el", null],   // 4
        ["there. A % sign will appear as a signal that a certain", "botón Extorsionar y envíalo. Un signo % aparecerá", null],   // 5
        ["percentage of the income of that business is now directed", "indicando que un porcentaje de los beneficios del negocio", null],   // 6
        ["to you.", "ahora se destinan a tí.", null],   // 7
        ["Note that different businesses pay you different amounts.", "Fíjate que los diferentes negocios paga diferentes", null],   // 8
        ["The guys with the briefcases are collectors - they carry", "cantidades Los que llevan el maletín son recaudadores -", null],   // 9
        ["the money you’re extorting from each business to your HQ.", "llevan el dinero que extorsionas de cada negocio a tu CG.", null],   // 10
        ["Don’t let the enemy destroy your HQ - if he does, you lose.", "No dejes que el enemigo destruya tu Cuartel General - si lo", null],   // 11
        ["If he kills too many of your collectors, you won’t receive", "hace pierdes. Si mata a demasiados recaudadores tuyos,", null],   // 12
        ["any extortion money until you get new collectors (they're", "no recibirás ningún dinero hasta que tengas nuevos", null],   // 13
        ["created automatically after a while). You’ll then risk", "recaudadores (ellos se crean automáticamente al rato).", null],   // 14
        ["going bankrupt. There’s no Chapter 5 in Legal Crime!", "Puedes arriesgarte a ir a la bancarrota.", null],   // 15
        ["Defend your territory by recruiting new gangsters (the", "Defiende tu territorio reclutando nuevos gangsters (los", null],   // 16
        ["buttons in the lower right corner). Remember that you", "botones en la parte inferior derecha). Recuerda que", null],   // 17
        ["have to pay every gangster - don't let your cash flow", "tienes que pagar a cada gangster - no dejes que tu efectivo", null],   // 18
        ["turn negative.", "se vuelva negativo.", null],   // 19
        ["Thugs just won't do anymore. You need more efficient", "Los Matones no irán más allá. Necesitas gangsters más", null],   // 20
        ["gangsters. Start bribing the army by extending the", "eficientes. Comienza sobornando al ejército elevando", null],   // 21
        ["second bar in the Spending window. This redirects", "la segunda barra de la ventana de costes. Esto redirecciona", null],   // 22
        ["a percentage of your income to the army, and after", "un porcentaje de tus ingresos al ejército, y al cabo", null],   // 23
        ["a while you’ll be able to recruit a better quality", "de un rato podrás reclutar gangsters de mejor calidad.", null],   // 24
        ["of gangster. When this becomes possible, new buttons", "Cuando esto sea posible, nuevos botones irán ", null],   // 25
        ["will appear at the lower right-hand corner of the", "apareciendo en la esquina inferior derecha de la", null],   // 26
        ["screen.", "pantalla.", null],   // 27
        ["Keep a close watch on your income - since each", "No pierdas de vista tus ingresos - ya que cada", null],   // 28
        ["gangster is a cost, you must keep on extorting to", "gangster tiene su coste, debes seguir extorsionando", null],   // 29
        ["be able to maintain a sizable army.", "para poder mantener un ejército creciente.", null],   // 30
        ["Pistol men are far better fighters than thugs and", "Los Pistoleros son mejores luchadores que los matones", null],   // 31
        ["they can kill at a distance. But thugs are cheaper", "y pueden matar desde distancia. Pero los Matones son", null],   // 32
        ["and are more efficient when smashing up property.", "más baratos y más eficientes para destruir una propiedad.", null],   // 33
        ["Snipers are excellent at defensive action - they", "Los tiradores son excelentes en defensa - ellos", null],   // 34
        ["shoot far and accurately (but slowly). Terrorists", "disparan lejos y aciertan (despacio). Los Terroristas", null],   // 35
        ["can demolish a building in a single attack. Thieves", "pueden derribar un edificio con un solo ataque.", null],   // 36
        ["allow you to steal money from enemy businesses. Try", "los ladrones roban dinero de los edificios enemigos.", null],   // 37
        ["out the possibilities!", "Prueba las posibilidades", null],   // 38
        ["When you extort money from a business, you can make it", "Cuanto extorsionas dinero de un negocio, puedes hacerlo", null],   // 39
        ["more profitable by upgrading it to a respectable", "más rentable actualizandolo a un respetable", null],   // 40
        ["illegal business, such as a Juke Joint. Click on", "negocio ilegar, como un BAR. Pulsa en", null],   // 41
        ["a business from which you are extorting money, then", "un negocio que estés extorsionando y entonces", null],   // 42
        ["click on the field of business that you wish to grow", "pulsa en el tipo de negocio que quieras llevar a", null],   // 43
        ["in - bootlegging, gambling, entertainment or", "cabo - contrabando, juego, entretenimiento o", null],   // 44
        ["troubleshooting.", "Crimen Organizado.", null],   // 45
        ["The larger your market share in any field of business, the", "Cuando más grande sea tu cuota de mercado en un tipo de negcio,", null],   // 46
        ["more money you’ll be making. If you achieve a monopoly", "más dinero harás. Si consigues el monopolio en un tipo", null],   // 47
        ["in a particular field, your income will be doubled.", "determinado, tus ingresos se duplicarán.", null],   // 48
        ["You can check your current market share by clicking on", "Puedes comprobar tu cuota actual seleccionando", null],   // 49
        ["your own HQ or on a business.", "tu propio CG o un negocio.", null],   // 50
        ["Note that all fields of business (except troubleshooting)", "Fíjate que todos los tipos de negocio (excepto crimen", null],   // 51
        ["can be legalized later in the game, significantly", "organizdo) se pueden legalizar más adelante en el juego.", null],   // 52
        ["reducing the profits they earn.", "Eso reducirá los beneficios que obtienen.", null],   // 53
        ["Businesses are more profitable downtown. They also cost", "Los negocios son más rentables en la ciudad. También", null],   // 54
        ["more, but they yield higher profits per dollar invested.", "cuestan más, pero dan mejores beneficios por dolar", null],   // 55
        ["The problem is that getting in is not so easy - they’re", "invertido. El problema es que entrar en ellos no es", null],   // 56
        ["the hardest to extort money from and you’ll have to", "fácil. Son los más dificiles de extorsionar y tendrás", null],   // 57
        ["bribe the police when you want to set up illegal", "que sobornar a la policía para poder montar un", null],   // 58
        ["businesses. Some gangsters are better at extortion than", "negocio ilegal. Algunos gangsters son mejores", null],   // 59
        ["others - their efficiency is proportional to their", "extorsionando que otros - su eficiencia es proporcional", null],   // 60
        ["fire power.", "a su fuerza de disparo.", null],   // 61
        ["When you bribe the police, you’ll be able to set up more", "Cuando sobornes a la policía, podrás montar más negocios", null],   // 62
        ["profitable illegal businesses in other blocks as well.", "ilegales rentables en otros bloques también", null],   // 63
        ["To bribe the police, adjust the bars in the Spending", "Para sobornar a la policía, ajusta las barras en la ", null],   // 64
        ["window.", "ventana de Gastos.", null],   // 65
        ["Keep an eye on your income and remember to compare it", "Echale un ojo a tus ingresos y recuerda comparalo con", null],   // 66
        ["to the income being earned by your enemy (use the Info", "los ingresos de tus enemigos (utiliza el mandato Info", null],   // 67
        ["command in the Menu). Don’t let him get too far ahead", "en el Menú). No dejes que se te escape demasiado", null],   // 68
        ["of you. Attack wherever and whenever you can.", "Ataca a dónde sea cuando puedas", null],   // 69
        ["Attack even when you can't!", "Ataca incluso cuando no puedas", null],   // 70
        ["This is only the beginning...", "Esto es solo el comienzo...", null],   // 71
        ["Close", "Cerrar", null],   // 72
        ["Next", "Siguiente", null],   // 73
        ["Previous", "Anterior", null],   // 74
        ["Close", "Cerrar", null],   // 75
        ["Next", "Siguiente", null],   // 76
        ["Previous", "Anterior", null],   // 77
        ["Close", "Cerrar", null],   // 78
    ],
    [   // group 17
        ["You have just lost your headquarters.", "Has perdido tu cuartel general.", "Вы потеряли свою базу."],   // 0
        ["You've just conquered %s's headquarters.", "Has conquistado el cuartel general de %s.", "%s потерял свою базу!"],   // 1
        ["Building", "Edificio", "Здание"],   // 2
        ["Ask Mayor to start bribing investigations (%ld politician favour points)", "Pedir al alcalde que comience investigaciones (%ld puntos políticos)", "Начать расследование по делу о коррупции (%ld пунктов Сената)"],   // 3
        ["Ask Mayor to start bribing investigations (1 politician favour point)", "Pedir al alcalde que comience investigaciones (1 punto político)", "Начать расследование по делу о коррупции (1 пункт Сената)"],   // 4
        ["Ask Mayor to legalize beer (%ld politician favour points)", "Pedir al alcalde que legalice la cerveza (%ld puntos políticos)", "Легализовать продажу пива (%ld пунктов Сената)"],   // 5
        ["Ask Mayor to legalize beer (1 politician favour point)", "Pedir al alcalde que legalice la cerveza (1 punto político)", "Легализовать продажу пива (1 пункт Сената)"],   // 6
        ["Ask Mayor to legalize wines (%ld politician favour points)", "Pedir al alcalde que legalice los vinos (%ld puntos políticos)", "Легализовать продажу вина (%ld пунктов Сената)"],   // 7
        ["Ask Mayor to legalize wines (1 politician favour point)", "Pedir al alcalde que legalice los vinos (1 punto político)", "Легализовать продажу вина (1 пункт Сената)"],   // 8
        ["Ask Mayor to legalize spirits (%ld politician favour points)", "Pedir al alcalde que legalice la bebida (%ld puntos políticos)", "Легализовать продажу алкоголя (%ld пунктов Сената)"],   // 9
        ["Ask Mayor to legalize spirits (1 politician favour point)", "Pedir al alcalde que legalice la bebida (1 punto político)", "Легализовать продажу алкоголя (1 пункт Сената)"],   // 10
        ["Ask Mayor to legalize dirty magazines (%ld politician favour points)", "Pedir al alcalde que legalice las revistas picantes (%ld puntos políticos)", "Легализовать массажные салоны (%ld пунктов Сената)"],   // 11
        ["Ask Mayor to legalize dirty magazines (1 politician favour point)", "Pedir al alcalde que legalice las revistas picantes (1 punto político)", "Легализовать массажные салоны (1 пункт Сената)"],   // 12
        ["Ask Mayor to legalize peep shows (%ld politician favour points)", "Pedir al alcalde que legalice espectátulo erótico (%ld puntos políticos)", "Легализовать стриптиз-клубы (%ld пунктов Сената)"],   // 13
        ["Ask Mayor to legalize peep shows (1 politician favour point)", "Pedir al alcalde que legalice espectáculo erótico (1 punto político)", "Легализовать стриптиз-клубы (1 пункт Сената)"],   // 14
        ["Ask Mayor to legalize bordellos (%ld politician favour points)", "Pedir al alcalde que legalice los burdeles (%ld puntos políticos)", "Легализовать ночные клубы (%ld пунктов Сената)"],   // 15
        ["Ask Mayor to legalize bordellos (1 politician favour point)", "Pedir al alcalde que legalice los burdeles (1 punto político)", "Легализовать ночные клубы (1 пункт Сената)"],   // 16
        ["Ask Mayor to legalize lottery (%ld politician favour points)", "Pedir al alcalde que legalice la lotería (%ld puntos políticos)", "Легализовать лотереи (%ld пунктов Сената)"],   // 17
        ["Ask Mayor to legalize lottery (1 politician favour point)", "Pedir al alcalde que legalice la lotería (1 punto político)", "Легализовать лотереи (1 пункт Сената)"],   // 18
        ["Ask Mayor to legalize bookmaking (%ld politician favour points)", "Pedir al alcalde que legalice las apuestas (%ld puntos políticos)", "Легализовать букмекерство (%ld пунктов Сената)"],   // 19
        ["Ask Mayor to legalize bookmaking (1 politician favour point)", "Pedir al alcalde que legalice las apuestas (1 punto político)", "Легализовать букмекерство (1 пункт Сената)"],   // 20
        ["Ask Mayor to legalize gambling (%ld politician favour points)", "Pedir al alcalde que legalice el juego (%ld puntos políticos)", "Легализовать игорный бизнес (%ld пунктов Сената)"],   // 21
        ["Ask Mayor to legalize gambling (1 politician favour point)", "Pedir al alcalde que legalice el juego (1 punto político)", "Легализовать игорный бизнес (1 пункт Сената)"],   // 22
        ["Repair", "Reparar", "Отремонтировать"],   // 23
        ["Set as primary training center", "Fijar como centro primario", "Сделать основным тренировочным центром"],   // 24
        ["Ask FBI to \"talk\" to boss (%ld FBI favour points)", "Pedir al FBI que \"hable\" con el jefe (%ld puntos FBI)", "Попросить ФБР \"поговорить\" с доном (%ld пунктов ФБР)"],   // 25
        ["Ask FBI to \"talk\" to boss (1 FBI favour point)", "Pedir al FBI que \"hable\" con el jefe (1 punto FBI)", "Попросить ФБР \"поговорить\" с доном (1 пункт ФБР)"],   // 26
        ["Ask Mayor to start investigations (%ld politician favour points)", "Pedir al alcalde que abra investigación (%ld puntos políticos)", "Начать депутатское расследование (%ld пунктов Сената)"],   // 27
        ["Ask Mayor to start investigations (1 politician favour point)", "Pedir al alcalde que abra investigación (1 punto político)", "Начать депутатское расследование (1 пункт Сената)"],   // 28
        ["Ask Mayor to start an evil rumour (%ld politician favour points)", "Pedir al alcalde que empieze un rumor (%ld puntos políticos)", "Распустить неблагоприятные слухи (%ld пунктов Сената)"],   // 29
        ["Ask Mayor to start an evil rumour (1 politician favour point)", "Pedir al alcalde que empiece un rumor (1 punt político)", "Распустить неблагоприятные слухи (1 пункт Сената)"],   // 30
        ["Ask Mayor to start a snitch rumour (%ld politician favour points)", "Pedir al alcalde que empiece rumor de chivato (%ld puntos políticos)", "Распустить слух о скором аресте дона (%ld пунктов Сената)"],   // 31
        ["Ask Mayor to start a snitch rumour (1 politician favour point)", "Pedir al alcalde que empiece rumor de chivato (1 punto polítio)", "Распустить слух о скором аресте дона (1 пункт Сената)"],   // 32
        ["Ask Mayor to announce player death (%ld politician favour points)", "Pedir al alcalde que anuncie la muerte del jugador (%ld puntos políticos)", "Объявить о смерти дона (%ld пунктов Сената)"],   // 33
        ["Ask Mayor to announce player death (1 politician favour point)", "Pedir al alcalde que anuncie la muerte del jugador (1 punto político)", "Объявить о смерти дона (1 пункт Сената)"],   // 34
        ["Ask FBI for snitch (%ld FBI favour points)", "Pedir al FBI un topo (%ld puntos FBI)", "Попросить ФБР завербовать информатора (%ld пунктов ФБР)"],   // 35
        ["Ask FBI for snitch (1 FBI favour point)", "Pedir al FBI un topo (1 punto FBI)", "Попросить ФБР завербовать информатора (1 пункт ФБР)"],   // 36
        ["Your headquarter has been destroyed.", "Tu cuartel general ha sido destruido.", "Ваша база была уничтожена..."],   // 37
        ["%s's headquater has been destroyed!", "El cuartel general de %s ha sido destruido", "%s потерял свою базу!"],   // 38
        ["Beer has been legalized.", "Se ha legalizado la cerveza.", "Продажа пива была легализована."],   // 39
        ["Wine has been legalized.", "Se ha legalizado el vino.", "Продажа вина была легализована."],   // 40
        ["Spirits have been legalized.", "Se ha legalizado la bebida.", "Продажа алкоголя была легализована."],   // 41
        ["Porn magazines have been legalized.", "Se han legalizado las revistas picantes.", "Массажные салоны были легализованы."],   // 42
        ["Peep shows have been legalized.", "Se han legalizado los espectáculos eróticos.", "Стриптиз-клубы были легализованы."],   // 43
        ["Bordellos have been legalized.", "Se han legalizado los burdeles.", "Ночные клубы были легализованы."],   // 44
        ["Lottery has been legalized.", "Se ha legalizado la lotería.", "Лотереи были легализованы."],   // 45
        ["Bookmaking has been legalized.", "Se han legalizado las apuestas.", "Букмекерство было легализовано."],   // 46
        ["Gambling has been legalized.", "Se ha legalizado el juego.", "Игорный бизнес был легализован."],   // 47
        ["Mayor declares that FBI will start bribing investigations ...", "El alcalde declara que el FBI abrirá investigaciones de soborno...", "Сенат принимает решение о начале расследований по делу о коррупции..."],   // 48
        ["Snitch at ...", "Un Topo en ...", "Информатор завербован..."],   // 49
    ],
    [   // group 18
        ["Road", "Carretera", "Дорога"],   // 0
    ],
    [   // group 19
        ["Game over. 15 minute demo limit expired !", "Fin del Juego. Han terminado los 15 mintuos de la demo", "Конец игры. 15 минут демо-версии подошли к концу!"],   // 0
        ["Game over. You have been defeated!", "Fin del juego. Has sido derrotado.", "Конец игры. На этот раз вы потерпели поражение..."],   // 1
        ["%s has been eliminated.", "%s ha sido eliminado.", "%s был уничтожен."],   // 2
        ["You have won ! The city belongs to your gang !", "¡Has ganado! La ciudad pertenece a tu banda", "Вы победили всех соперников и завоевали Чикаго!"],   // 3
        ["You have won ! The city belongs to your alliance !", "Has ganado ! La ciudad pertenece a tu alianza", "Ваш альянс одержал победу. Поздравляем!"],   // 4
        ["Welcome to %s, %s !", "Bienvenido a %s, %s !", "Добро пожаловать в Чикаго!"],   // 5
        ["%s has quit the game.", "%s ha abandonado el juego.", "%s покинул игру."],   // 6
        ["%s has been dropped.", "%s se ha caido.", "%s был отключен от игры."],   // 7
        ["You've met the objectives ... You have won !", "Has conseguido los objetivos.. ¡Has ganado!", "Вы достигли поставленной цели... поздравляем!"],   // 8
        ["You've met the objectives ... Your alliance has won !", "Has conseguido los objetivos... ¡Tu alianza ha ganado!", "Ваш альянс достиг поставленной цели... поздравляем!"],   // 9
        ["Game over. You couldn't meet the objectives!", "Fin del juego. No has conseguido los objetivos", "Конец игры. Вы не достигли поставленной цели..."],   // 10
    ],
    [   // group 20
        ["You're out of funds.", "No tienes fondos.", "У вас закончились деньги."],   // 0
        ["Interest %ld", "Interés %ld", "---"],   // 1
        ["FBI \"visits\" you ...", "El FBI te \"visita\" ...", "ФБР нагрянуло к вам в гости..."],   // 2
        ["Legal", "Legal", "Легальный бизнес"],   // 3
        ["Bootlegging", "Contrabando", "Бутлегерство"],   // 4
        ["Entertainment", "Entretenimiento", "Развлечения"],   // 5
        ["Gambling", "Juego", "Игорный бизнес"],   // 6
        ["Troubleshooting", "Crimen Organizado", "Решение проблем"],   // 7
        ["Support", "Soporte", "Поддержка"],   // 8
        ["%s has a business at ...", "%s tiene un negocio en...", "Позвольте сообщить, что %s имеет контору по следующему адресу..."],   // 9
        ["%s's funds are %s", "%s tiene %s en fondos", "Позвольте сообщить, что %s сейчас имеет %s"],   // 10
        ["%s's income is %s", "Los ingresos de %s son %s", "Позвольте сообщить, что %s сейчас имеет доход в %s"],   // 11
        ["%s has %d gangsters.", "%s tiene %d gantgsters.", "Позвольте сообщить, что %s сейчас содержит %d гангстеров"],   // 12
        ["%s's market share in %s is %3.0f %%.", "La cuota de mercado de %s en %s es %3.0f %%.", "%s: %s имеет долю в %3.0f %%"],   // 13
        ["%s has a gangster at ...", "%s tiene un gangster en ...", "Позвольте сообщить, что %s отправил своего гангстера по следующему адресу..."],   // 14
        ["%s's market share in %s is %f.", "La cuota de mercado de %s en %s es %f.", "%s: %s имеет долю в %3.0f %%"],   // 15
        ["Enemy Hq location ...", "Cuartel General Enemigo... ", "Позвольте сообщить координаты базы противника..."],   // 16
        ["Recruit thug ($%s)", "Reclutar Matón ($%s)", "Нанять вышибалу ($%s)"],   // 17
        ["Recruit gun man ($%s and %1.0f Army favour point)", "Reclutar Pistolero ($%s y %1.0f Puntos del ejército)", "Нанять стрелка ($%s и %1.0f пункт армии)"],   // 18
        ["Recruit thompson man ($%s and %1.0f Army favour points)", "Reclutar Hombre Thomson ($%s y %1.0f Puntos del ejército)", "Нанять гробовщика ($%s и %1.0f пунктов армии)"],   // 19
        ["Recruit terrorist ($%s and %1.0f Army favour points)", "Reclutar Terrorista ($%s y %1.0f Puntos del ejército)", "Нанять террориста ($%s и %1.0f пунктов армии)"],   // 20
        ["Recruit sniper ($%s and %1.0f Army favour points)", "Reclutar Tirador ($%s y %1.0f Puntos del ejército)", "Нанять снайпера ($%s и %1.0f пунктов армии)"],   // 21
        ["Recruit shotgun man ($%s and %1.0f Army favour points)", "Reclutar Recortada ($%s y %1.0f Puntos del ejército)", "Нанять налетчика ($%s и %1.0f пунктов армии)"],   // 22
        ["Recruit hitman ($%s and %1.0f Army favour points)", "Reclutar Asesino ($%s y %1.0f Puntos del ejército)", "Нанять убийцу ($%s и %1.0f пунктов армии)"],   // 23
        ["Recruit cadillac ($%s and %1.0f Army favour points)", "Reclutar Cadillac ($%s y %1.0f Puntos del ejército)", "Купить \"Кадиллак\" ($%s и %1.0f пунктов армии)"],   // 24
        ["Recruit thief ($%s and %1.0f Army favour point)", "Reclutar Ladrón ($%s y %1.0f Puntos del ejército)", "Нанять вора ($%s и %1.0f пункт армии)"],   // 25
        ["A rumour : %s blackmails his customers ...", "Un rumor : %s chantajea a sus clientes ...", "Последняя история: говорят, что %s обманывает своих собственных людей..."],   // 26
        ["Mayor declares that %s's affairs will be investigated ...", "El Alcalde declara que los asuntos de %s serán investigados.", "Сенат объявляет о начале специального расследования, главный подозреваемый -- %s..."],   // 27
        ["Former FBI agent reveals that %s used to be a snitch ...", "Un agente del FBI declara que %s solía ser un chivato...", "Бывший агент ФБР публично заявляет, что %s был информатором Бюро..."],   // 28
        ["Mayor announces that notorious criminal %s died peacefully in his bed last night.", "El alcalde anuncia que el criminal %s murió pacíficamente mientras dormía.", "Председатель Верхней палаты Сената сообщает, что этой ночью скоропостижно скончался %s..."],   // 29
    ],
    [   // group 21
        ["Building", "Edificio", "Здание"],   // 0
    ],
    [   // group 22
        ["Headquarters", "Cuartel General", "База"],   // 0
    ],
    [   // group 23
        ["Road", "Carretera", "Дорога"],   // 0
    ],
    [   // group 24
        ["%s is dead.", "%s está muerto.", "%s убит."],   // 0
    ],
    [   // group 25
        ["Not enough IOU points to upgrade business.", "No hay suficientes puntos IOU para actualizar el negocio.", "Недостаточная степень влияния, чтобы открыть новую контору."],   // 0
        ["Not enough money to upgrade business.", "No tienes dinero para actualizar", "Недостаточно денег, чтобы открыть новую контору."],   // 1
        ["Collector --> Hq $%ld", "Recaudador --> Cg $&ld", "Курьер принес на базу $%ld"],   // 2
        ["$%s given to %s.", "$%s dado a %s.", "%s получил $%s."],   // 3
        ["$%s received from %s.", "$%s recibidos de %s.", "%s передал вам $%s."],   // 4
        ["Game over. Your demo time limit 15 minutes is up !", "Fin de Juego. Se acabó el límte de 15 minutos", "Конец игры. 15 минут демо-версии истекли!"],   // 5
        ["Register Legal Crime to get a full game.", "Regístrate para obtener un juego completo.", "Лицензионный номер вы можете получить по адресу register@capone.ru"],   // 6
        ["More details at http://www.byteenchanters.com", "Más detalles en http://www.cronis.com/x", "Более подробную информацию вы найдете по адресу www.capone.ru"],   // 7
        ["%s's demo limit is up !", "%s's límite de demo se acabó", "%s покидает игру из-за ограничения демо-версии."],   // 8
        ["%s has been eliminated.", "%s ha sido eliminado.", "%s был уничтожен."],   // 9
    ],
    [   // group 26
        ["Police", "Policía", "Полиция"],   // 0
    ],
    [   // group 27
        ["Road", "Calle", "Дорога"],   // 0
        ["Road", "Calle", "Дорога"],   // 1
    ],
    [   // group 28
        ["Cops raid your business !", "Policía hace una redada", "Полиция устроила облаву в одной из ваших контор!"],   // 0
        ["Cops release the gangster.", "Policía suelta a tu gangster.", "Полицейские отпустили вашего гангстера..."],   // 1
    ],
    [   // group 29
        ["Go To", "Ir A", "Идти"],   // 0
        ["Attack", "Atacar", "Атаковать"],   // 1
        ["Guard", "Vigilar", "Охранять"],   // 2
        ["Extort Business", "Extorsionar Negocio", "Выбить деньги"],   // 3
        ["Stand Ground", "Quieto", "Охранять"],   // 4
        ["Frency", "Frenético", ""],   // 5
        ["Force Go To", "Forzar Ir A", "Идти, ни на что не отвлекаясь"],   // 6
        ["Force Attack", "Forzar AtacarÀòàêîâàòü, íè íà ÷òî íå îòâëåêàÿñü", null],   // 7
        ["Patrol", "Patrullar", "Патрулировать"],   // 8
        ["Unload", "Descargar", "Высадить гангстеров"],   // 9
        ["Disguise", "Camuflar", "Замаскироваться"],   // 10
        ["Ask cops to arrest gangster", "Pedir a la Poli que arresten al gangster", "Попросить полицию арестовать этого гангстера"],   // 11
        ["Pay snitch to switch sides ($200.000)", "Pagar a un topo para cambiar bando ($200.000)", "Перекупить информатора ($200.000)"],   // 12
        ["Collector", "Recaudador", "Курьер"],   // 13
        ["Salary $%ld", "Salario $%ld", "Зарплата $%ld"],   // 14
        ["All the Boyz are killed.", "Todos los chicos están muertos.", "Все убиты."],   // 15
        ["$%s stolen from %s.", "$%s robado de %s.", "%s потерял $%s."],   // 16
        ["%s stole $%s.", "%s robó $%s.", "%s украл $%s."],   // 17
        ["%s stole $%s.", "%s robó $%s.", "%s украл $%s."],   // 18
        ["%s switches sides.", "%s cambia de bando.", "%s сменил сторону."],   // 19
        ["$%s stolen from %s.", "$%s robado de %s.", "%s потерял $%s."],   // 20
        ["%s stole $%s.", "%s robó $%s.", "%s украл $%s."],   // 21
        ["%s brought $%ld.", "%s trajo $%ld.", "%s принес $%ld."],   // 22
    ],
    [   // group 30
        ["'%s' is lost.", "'%s' se perdió", "Последние потери: '%s'"],   // 0
        ["Upgrade to Bootlegging biz", "Actualizar a Contrabando", "Открыть бутлегерскую контору"],   // 1
        ["Upgrade to Entertainment biz", "Actualizar a Entretenimiento", "Открыть нелегальные развлечения"],   // 2
        ["Upgrade to Gambling biz", "Actualizar a Juego", "Открыть игорное заведение"],   // 3
        ["Upgrade to Troubleshooting biz", "Actualizar a Crimen Organizado", "Открыть \"контору по решению любых проблем\""],   // 4
        ["Upgrade to Supporting biz", "Actualizar a Soporte", "Открыть вспомогательную контору"],   // 5
        ["Repair ($%ld)", "Reparar ($%ld)", "Отремонтировать ($%ld)"],   // 6
        ["Sell for $%ld", "Vender por $%ld", "Продать за $%ld"],   // 7
        ["Set as primary training center", "Fijar como centro de entrenamiento primario", "Сделать основным тренировочным центром"],   // 8
        ["Upgrade to %s ($%s)", "Actualizar a %s ($%s)", "%s ($%s)"],   // 9
        ["Upgrade to %s ($%s and 1 Police favour point)", "Actualizar a %s ($%s y un punto de favor de la Poli)", "%s ($%s и 1 пункт полиции)"],   // 10
        ["Upgrade to %s ($%s and %ld Police favour points)", "Actualizar a %s ($%s y %ld puntos de favor de la Poli)", "%s ($%s и %ld пунктов полиции)"],   // 11
        ["Back", "Atrás", "Вернуться"],   // 12
        ["Ask Cops to raid the business (%ld police favour points)", "Pedir a los polis que hagan redada (%ld puntos de favor de la Poli)", "Попросить полицию \"навестить\" этот бизнес (%ld пунктов полиции)"],   // 13
        ["Ask Cops to raid the business (1 police favour point)", "Pedir a los polis que hagan redada (1 punto de favor de la Poli)", "Попросить полицию \"навестить\" этот бизнес (1 пункт полиции)"],   // 14
        ["Ask Mayor to demolish the building (%ld politician favour points)", "Pedir al alcalde que demuela edificio (%ld puntos de favor políticos)", "Принять постановление об уничтожении этого здания (%ld пунктов Сената)"],   // 15
        ["Ask Mayor to demolish the building (1 politician favour point)", "Pedir al alcalde que demuel edifico (1 punto de favor político)", "Принять постановление об уничтожении этого здания (1 пункт Сената)"],   // 16
        ["Ask Mayor to arrange brownout (%ld politician favour points)", "Pedir al alcalde que organice un apagón (%ld puntos de favor políticos)", "Временно отключить электричество в квартале (%ld пунктов Сената)"],   // 17
        ["Ask Mayor to arrange brownout (1 politician favour point)", "Pedir al alcalde que organice un apagón (1 punto de favor político)", "Временно отключить электричество в квартале (1 пункт Сената)"],   // 18
        ["Building", "Edificio", "Здание"],   // 19
        ["Building has been demolished ...", "Edificio demolido ...", "Здание было уничтожено..."],   // 20
        ["Building has been demolished ...", "Edificio demolido ...", "Здание было уничтожено..."],   // 21
        ["%s founds a %s.", "%s funda un %s.", "%s открыл новое заведение (%s)."],   // 22
        ["%s owner calls the cops !", "Dueño de %s llama a los polis !", "Хозяин заведения вызвал полицию!"],   // 23
    ],
    [   // group 31
        ["Your practise opponent is %s.", "Tu oponente va a ser %s.", "Ваш противник -- %s"],   // 0
    ],
    [   // group 32
        ["Cop", "Poli", "Полицейский"],   // 0
    ],
    [   // group 33
        ["Police Station", "Comisaría", "Полицейский участок"],   // 0
    ],
    [   // group 34
        ["Cop", "Poli", "Полицейский"],   // 0
    ],
    [   // group 35
        ["Cadillac", "Cadillac", "Кадиллак"],   // 0
    ],
    [   // group 36
        ["%s (%d, %d) Max %d gamers", "%s (%d, %d) Máx %d jugadores", "%s (%d, %d) %d игроков"],   // 0
    ],
];
