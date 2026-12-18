// Ommaviy sayt matnlari. null = hali kiritilmagan.

export type Locale = 'uz' | 'ru';
type Pair = [string, string];
type L10n = { uz: string | null; ru: string | null };
type Clinic = { name: { uz: string; ru: string }; phone: string | null; telegram: string | null; address: L10n; mapUrl: string | null; hours: L10n; license: string | null; siteUrl: string | null };
type Doctor = { name: string; role: { uz: string; ru: string }; about?: { uz: string; ru: string } };

export const clinic: Clinic = {
  name: { uz: 'Oltin Vodiy', ru: 'Олтин Водий' },
  phone: null,        // masalan: '+998 90 123 45 67'
  telegram: null,     // masalan: 'oltinvodiy_admin' (@ belgisisiz; qabulxona akkaunti)
  address: { uz: null, ru: null },
  mapUrl: null,       // Google yoki Yandex xaritadagi havola
  hours: { uz: null, ru: null }, // masalan: 'Dushanba–shanba, 8:00–18:00'
  license: null,      // litsenziya raqami va sanasi
  siteUrl: null,      // masalan: 'https://oltinvodiy.uz'
};

// Shifokorlar: { name, role: {uz, ru}, about: {uz, ru}, photo: 'fayl.jpg' } (rasm src/photos ichida, ixtiyoriy)
export const doctors: Doctor[] = [];

// Yoʻnalishlar. Klinikada yoʻgʻini oʻchiring, borini qoʻshing.
export const services: { id: string; uz: Pair; ru: Pair }[] = [
  { id: 'terapevt', uz: ['Terapevt', 'Isitma, holsizlik, yoʻtal. Nimadan boshlashni bilmasangiz, shu shifokordan boshlang.'], ru: ['Терапевт', 'Температура, слабость, кашель. Если не знаете, с чего начать, начните с этого врача.'] },
  { id: 'kardiolog', uz: ['Kardiolog', 'Qon bosimi, yurak urishi, nafas qisishi.'], ru: ['Кардиолог', 'Давление, сердцебиение, одышка.'] },
  { id: 'nevrolog', uz: ['Nevrolog', 'Bosh ogʻrigʻi, bosh aylanishi, bel va boʻyin ogʻrigʻi, uvishish.'], ru: ['Невролог', 'Головная боль, головокружение, боль в спине и шее, онемение.'] },
  { id: 'pediatr', uz: ['Pediatr', 'Bolalar koʻrigi: tugʻilgandan 18 yoshgacha.'], ru: ['Педиатр', 'Приём детей от рождения до 18 лет.'] },
  { id: 'ginekolog', uz: ['Ginekolog', 'Ayollar salomatligi, homiladorlik kuzatuvi.'], ru: ['Гинеколог', 'Женское здоровье, ведение беременности.'] },
  { id: 'lor', uz: ['LOR', 'Quloq, tomoq va burun kasalliklari.'], ru: ['ЛОР', 'Болезни уха, горла и носа.'] },
  { id: 'uzi', uz: ['UZI', 'Qorin boʻshligʻi, buyrak, qalqonsimon bez va boshqa aʼzolar tekshiruvi.'], ru: ['УЗИ', 'Обследование брюшной полости, почек, щитовидной железы и других органов.'] },
  { id: 'laboratoriya', uz: ['Laboratoriya', 'Qon va siydik tahlillari.'], ru: ['Лаборатория', 'Анализы крови и мочи.'] },
];

// Shikoyat → yoʻnalish. Eʼlon qilishdan oldin klinika shifokori tasdiqlashi kerak.
export const complaints: { to: string; uz: string; ru: string }[] = [
  { to: 'nevrolog', uz: 'Boshim ogʻriyapti', ru: 'Болит голова' },
  { to: 'kardiolog', uz: 'Bosimim koʻtariladi', ru: 'Повышается давление' },
  { to: 'nevrolog', uz: 'Belim ogʻriyapti', ru: 'Болит спина' },
  { to: 'lor', uz: 'Tomogʻim ogʻriyapti', ru: 'Болит горло' },
  { to: 'lor', uz: 'Qulogʻim ogʻriyapti', ru: 'Болит ухо' },
  { to: 'pediatr', uz: 'Bolam kasal', ru: 'Заболел ребёнок' },
  { to: 'ginekolog', uz: 'Homiladorman', ru: 'Я беременна' },
  { to: 'terapevt', uz: 'Doim charchayman', ru: 'Постоянная усталость' },
  { to: 'laboratoriya', uz: 'Tahlil topshirmoqchiman', ru: 'Хочу сдать анализы' },
  { to: 'terapevt', uz: 'Bilmayman', ru: 'Не знаю' },
];

export const prep: { uz: Pair; ru: Pair }[] = [
  { uz: ['Qon tahlili', 'Koʻpincha ertalab, och qoringa topshiriladi. Oddiy suv ichish mumkin. Dori ichayotgan boʻlsangiz, uni oʻzingizcha toʻxtatmang, shifokorga ayting.'], ru: ['Анализ крови', 'Чаще всего сдают утром натощак. Можно пить обычную воду. Если принимаете лекарства, не отменяйте их сами, скажите врачу.'] },
  { uz: ['Qorin boʻshligʻi UZI', 'Odatda bir necha soat ovqat yemasdan kelinadi. Aniq vaqtni yozilayotganda soʻrang.'], ru: ['УЗИ брюшной полости', 'Обычно приходят, не поев несколько часов. Точное время уточните при записи.'] },
  { uz: ['Birinchi qabul', 'Pasport, oldingi tahlil va xulosalar, ichayotgan dorilaringiz roʻyxatini oling.'], ru: ['Первый приём', 'Возьмите паспорт, прежние анализы и заключения, список лекарств, которые принимаете.'] },
  { uz: ['Bola bilan kelish', 'Tugʻilganlik guvohnomasi va emlash daftarchasini oling.'], ru: ['Приём ребёнка', 'Возьмите свидетельство о рождении и прививочную карту.'] },
];

export const text = {
  uz: {
    lang: 'uz', title: 'Oltin Vodiy klinikasi: shifokor qabuliga yozilish', skip: 'Asosiy matnga oʻtish',
    desc: 'Oltin Vodiy klinikasi: shifokor qabuli, UZI va laboratoriya. Qaysi shifokorga borishni aniqlang va qabulga yoziling.',
    menu: 'Menyu', navs: [['shifokor-tanlash', 'Qaysi shifokor?'], ['yonalishlar', 'Yoʻnalishlar'], ['shifokorlar', 'Shifokorlar'], ['tayyorgarlik', 'Tayyorgarlik'], ['aloqa', 'Aloqa']],
    kind: 'klinikasi', h1: 'Shifokor koʻrigi, UZI va tahlillar bir joyda', lead: 'Kerakli shifokorni tanlang va qabulga yoziling. Qaysi shifokor kerakligini bilmasangiz, saytning oʻzi aytib beradi.',
    sceneAlt: 'Rasm: shifokor bemorni qabul qilmoqda',
    stepsH: 'Qabul qanday oʻtadi', steps: [['Yozilasiz', 'Saytda shifokor va qulay kunni tanlaysiz.'], ['Shifokorga kelasiz', 'Shifokor koʻradi va kerak boʻlsa tahlil yoki UZI buyuradi.'], ['Tekshiruvdan oʻtasiz', 'Natijani shifokor koʻrib, davolanishni tushuntiradi.'], ['Kassada toʻlaysiz', 'Hamma xizmat uchun oxirida bir marta toʻlaysiz.']] as Pair[],
    book: 'Qabulga yozilish', find: 'Shifokor tanlash', call: 'Qoʻngʻiroq qilish',
    findH: 'Sizni nima bezovta qilyapti?', findP: 'Bittasini tanlang, kimdan boshlashni aytamiz.', findEmpty: 'Shikoyatni tanlang. Mos shifokor shu yerda chiqadi.', start: 'Shu shifokordan boshlang:', bookTo: 'Shu yoʻnalishga yozilish',
    note: 'Bu tashxis emas, faqat birinchi qadam.', emergency: 'Koʻkrakda kuchli ogʻriq, nafas yetmasligi, hushdan ketish, nutq yoki yuz qiyshayishi boʻlsa, kutmang: 103 ga qoʻngʻiroq qiling.', call103: '103 ga qoʻngʻiroq',
    servH: 'Yoʻnalishlar', docH: 'Shifokorlar', docEmpty: 'Shifokorlarning ismi, mutaxassisligi va surati shu yerda chiqadi.',
    prepH: 'Kelishdan oldin', bookH: 'Qabulga yozilish', bookP: 'Formani toʻldiring. Soʻrov matni tayyorlanadi, uni qabulxonaga oʻzingiz yuborasiz. Qabulxona vaqtni tasdiqlaydi.',
    f: { name: 'Ismingiz', phone: 'Telefon raqamingiz', service: 'Yoʻnalish', date: 'Qulay kun', time: 'Qulay vaqt', choose: 'Tanlang', times: ['Ertalab', 'Tushdan keyin', 'Farqi yoʻq'], submit: 'Soʻrovni tayyorlash', privacy: 'Sayt maʼlumotlaringizni saqlamaydi.' },
    js: { eName: 'Ismingizni yozing.', ePhone: 'Raqamni toʻliq yozing, masalan +998 90 123 45 67.', eService: 'Yoʻnalishni tanlang.', eDate: 'Bugungi yoki keyingi kunni tanlang.', ready: 'Soʻrov tayyor', sendTg: 'Telegramda yuborish', sendSms: 'SMS qilib yuborish', copy: 'Matnni nusxalash', copied: 'Nusxalandi', copyFail: 'Nusxalab boʻlmadi. Matnni belgilab, qoʻlda nusxalang.', noContact: 'Klinikaning aloqa maʼlumoti hali kiritilmagan, soʻrovni yuborib boʻlmaydi.', hello: 'Assalomu alaykum! Qabulga yozilmoqchiman.' },
    contactH: 'Aloqa', c: { phone: 'Telefon', address: 'Manzil', hours: 'Ish vaqti', telegram: 'Telegram', license: 'Litsenziya', map: 'Xaritada ochish' }, todo: 'kiritiladi',
    foot: 'Saytdagi maʼlumot shifokor maslahati oʻrnini bosmaydi.',
  },
  ru: {
    lang: 'ru', title: 'Клиника Олтин Водий: запись на приём к врачу', skip: 'Перейти к содержанию',
    desc: 'Клиника Олтин Водий: приём врачей, УЗИ и лаборатория. Узнайте, к какому врачу идти, и запишитесь на приём.',
    menu: 'Меню', navs: [['shifokor-tanlash', 'Какой врач?'], ['yonalishlar', 'Направления'], ['shifokorlar', 'Врачи'], ['tayyorgarlik', 'Подготовка'], ['aloqa', 'Контакты']],
    kind: 'клиника', h1: 'Приём врачей, УЗИ и анализы в одном месте', lead: 'Выберите врача и запишитесь на приём. Если не знаете, какой врач нужен, сайт подскажет.',
    sceneAlt: 'Рисунок: врач принимает пациента',
    stepsH: 'Как проходит приём', steps: [['Записываетесь', 'Выбираете на сайте врача и удобный день.'], ['Приходите к врачу', 'Врач осматривает и при необходимости назначает анализы или УЗИ.'], ['Проходите обследование', 'Врач смотрит результат и объясняет лечение.'], ['Платите в кассе', 'За все услуги платите один раз в конце.']] as Pair[],
    book: 'Записаться на приём', find: 'Выбрать врача', call: 'Позвонить',
    findH: 'Что вас беспокоит?', findP: 'Выберите один вариант, и мы подскажем, с кого начать.', findEmpty: 'Выберите жалобу. Подходящий врач появится здесь.', start: 'Начните с этого врача:', bookTo: 'Записаться по этому направлению',
    note: 'Это не диагноз, а только первый шаг.', emergency: 'Сильная боль в груди, нехватка воздуха, потеря сознания, нарушение речи или перекос лица: не ждите, звоните 103.', call103: 'Позвонить 103',
    servH: 'Направления', docH: 'Врачи', docEmpty: 'Здесь появятся имена, специальности и фото врачей.',
    prepH: 'Перед визитом', bookH: 'Запись на приём', bookP: 'Заполните форму. Сайт подготовит текст заявки, а вы сами отправите его в регистратуру. Время подтвердит регистратура.',
    f: { name: 'Ваше имя', phone: 'Ваш телефон', service: 'Направление', date: 'Удобный день', time: 'Удобное время', choose: 'Выберите', times: ['Утром', 'После обеда', 'Не важно'], submit: 'Подготовить заявку', privacy: 'Сайт не хранит ваши данные.' },
    js: { eName: 'Напишите ваше имя.', ePhone: 'Введите номер полностью, например +998 90 123 45 67.', eService: 'Выберите направление.', eDate: 'Выберите сегодняшний или более поздний день.', ready: 'Заявка готова', sendTg: 'Отправить в Telegram', sendSms: 'Отправить по SMS', copy: 'Скопировать текст', copied: 'Скопировано', copyFail: 'Не удалось скопировать. Выделите текст и скопируйте вручную.', noContact: 'Контакты клиники ещё не указаны, отправить заявку нельзя.', hello: 'Здравствуйте! Хочу записаться на приём.' },
    contactH: 'Контакты', c: { phone: 'Телефон', address: 'Адрес', hours: 'Часы работы', telegram: 'Telegram', license: 'Лицензия', map: 'Открыть на карте' }, todo: 'будет указано',
    foot: 'Информация на сайте не заменяет консультацию врача.',
  },
};
