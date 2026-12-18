# Klinika axborot tizimi: dizayn

Sana: 2026-11-30. Holati: **tasdiqlangan (2026-11-30)**.

Belgilar: **[Buyurtmachi]** buyurtmachi aytgan, **[Taklif]** ijrochi tanlagan va oʻzgartirish mumkin, **[Ochiq]** javob kutilmoqda.

## 1. Maqsad

Bemor qaysi shifokorga borsa ham tashxis, tahlil, dori va toʻlovlari bitta profilda yigʻiladi. Oxirida kassada toʻlaydi, Telegram bot esa bemorning oʻziga qisqa hisobot yuboradi: kirgan shifokorlar, tahlil natijalari va jami summa. **[Buyurtmachi]**

Muvaffaqiyat mezoni: 3-boʻlimdagi yoʻl qogʻozsiz, bir marta kiritish bilan oxirigacha oʻtadi.

**Kirmaydi (MVP):** Telegramda tashxis, dori, PDF, eslatma va tarix buyruqlari; eski maʼlumotni koʻchirish, Payme/Click, fiskal chek, DMED ulanishi, laboratoriya uskunalari, statsionar, dorixona ombori, mobil ilova.

**Boʻlmasligi kerak:** bemor maʼlumoti begonaga koʻrinishi yoki boshqa odamning Telegramiga ketishi; toʻlov olinib, hisobot jimgina yoʻqolishi.

## 2. Qarorlar

| Mavzu | Qaror | Kimniki |
|---|---|---|
| Eski maʼlumot | Koʻchirilmaydi, hammasi yangidan kiritiladi | Buyurtmachi |
| Toʻlov | Tashrif oxirida, kassada | Buyurtmachi |
| Telegram | Faqat kirgan shifokorlar, tahlil natijalari va jami summa | Buyurtmachi |
| Tashxis, dori | Telegramga bormaydi, saytdagi profilda koʻrinadi | Buyurtmachi, Taklif |
| Rozilik | Botga ulanishda bitta tugma bilan olinadi | Buyurtmachi (dastlabki topshiriq) |
| Filial | 1 ta, bazada `branch_id` boshidan | Taklif |
| Toʻlov turi | Naqd va karta, kassir belgilaydi. Qisman toʻlov va qaytarish bor | Taklif |
| SMS | Almashtiriladigan modul. Ishlab chiqishda SMS lokal jurnalga yoziladi | Taklif, provayder ochiq |
| Laboratoriya | Natija qoʻlda kiritiladi | Taklif |
| Bemorni tanish | Telefon, F.I.Sh., tugʻilgan sana; JSHSHIR ixtiyoriy va takrorlanmas | Taklif |
| Til, tashxis | Uz lotin + ru; MKB-10 kodi + erkin matn | Taklif |
| Server | Oʻzbekistondagi data-markaz | Taklif, yurist tasdiqlaydi |
| Admin | Bosh shifokor va texnik Admin alohida | Taklif |
| Navbat | `pg-boss` (Redis + BullMQ oʻrniga) | Taklif |

### Yondashuvlar

| Variant | Yutuq | Kamchilik |
|---|---|---|
| **A. Next.js + worker + umumiy `core`** (tavsiya) | Bitta til, kam server, ruxsat bitta joyda | Modul chegarasini intizom bilan ushlash kerak |
| B. Next.js + NestJS | Katta jamoaga qulay | Koʻproq kod va xizmat |
| C. Tayyor tizim + sayt | Tez boshlanadi | Bu ssenariy va botga moslash qiyin |

## 3. Asosiy yoʻl

1. Bemor saytdan yoki registraturadan yoziladi. Kelganda registratura `Visit` ochadi.
2. Xizmat `ServiceOrder` boʻlib qoʻshiladi. Tahlil boʻlsa, laborantda `LabOrder` paydo boʻladi.
3. Laborant natijani kiritadi va tasdiqlaydi.
4. Terapevt natijani koʻradi, xulosa, tashxis, retsept yozadi, imzolaydi va kardiologga yoʻllanma beradi.
5. Kardiolog yoʻllanma orqali oldingi natija va xulosalarni koʻradi, oʻzinikini yozadi.
6. Kassir xizmatlar va summani koʻradi, toʻlov oladi.
7. Toʻliq toʻlangach tashrif yopiladi va bot qisqa hisobot yuboradi.

## 4. Arxitektura

```
apps/web               ommaviy sayt, bemor kabineti, xodim panellari (Next.js App Router, Tailwind)
apps/worker            Telegram bot (grammY), navbat
packages/core          biznes qoidalar va ruxsatlar; maʼlumotga yagona yoʻl
packages/db            Prisma sxema, SQL migratsiya, shifrlash, audit
packages/integrations  sms, telegram, kelajakda toʻlov va dmed
packages/i18n          uz, ru
tests/                 ruxsat va e2e testlar
```

- TypeScript, PostgreSQL, Prisma (oxirgi barqaror versiya; RC ishlatilmaydi). Versiyalar 0-bosqichda qotiriladi.
- `apps/*` bazaga toʻgʻridan-toʻgʻri murojaat qilmaydi, faqat `core` orqali.
- Lokal: Docker Compose (postgres, web, worker). Ishlab chiqarishda HTTPS uchun teskari proksi.
- Worker uchun `api.telegram.org` ga chiqish ochiq boʻlishi shart.
- Hozirgi statik saytning matnlari va "Qaysi shifokor?" boʻlimi `apps/web` ga koʻchadi.

## 5. Maʼlumotlar modeli

**Odamlar:** User, Role, Patient, PatientGuardian, Doctor, Department, Branch.
**Qabul:** Service, ServicePrice, Schedule, Appointment, Visit, Encounter, Referral, ServiceOrder.
**Tibbiy:** EncounterNote, Diagnosis, Prescription, PrescriptionItem, LabOrder, LabTest, ReferenceRange, LabResult, Attachment.
**Pul:** Invoice, InvoiceItem, Payment, Refund, CashShift.
**Aloqa va nazorat:** TelegramLink, Notification, Consent, AccessGrant, AuditLog.

`Visit` markaziy. `Encounter` bitta shifokor qabuli. `ServiceOrder` koʻrsatilgan xizmat qatori: invoys va laboratoriya shundan hosil boʻladi, shu sabab shifokorsiz tahlil ham ishlaydi. `Patient` `User` dan alohida: bitta telefondan oila foydalanishi mumkin.

### Holatlar

| Obyekt | Holatlar |
|---|---|
| Appointment | requested → confirmed → arrived → done; cancelled, no_show |
| Visit | open → billing → closed; cancelled |
| Encounter | waiting → in_progress → signed; cancelled |
| Referral | sent → accepted → done; declined, expired |
| LabOrder | ordered → collected → verified; cancelled |
| Invoice | draft → issued → partial → paid; void |
| Notification | pending → sent; failed, skipped |

### Buzilmas qoidalar

1. Bir shifokorning ustma-ust vaqtiga ikki faol yozuv tushmaydi (PostgreSQL exclusion constraint).
2. Bemorda bir filialda bitta ochiq Visit (partial unique index).
3. Imzolangan xulosa va tasdiqlangan natija oʻzgarmaydi, sababli yangi versiya yaratiladi.
4. Pul butun soʻmda. Narx ServiceOrder yaratilganda nusxalanadi.
5. Invoys chiqarilishi uchun barcha Encounter signed yoki cancelled. Kutilayotgan tahlil toʻlovga toʻsiq emas.
6. Toʻlovda idempotency kaliti bor; toʻlovlar yigʻindisi invoysdan oshmaydi.
7. Yopilgan Visit ga xizmat qoʻshilmaydi, yangi Visit ochiladi.
8. Chegirma sababi yoziladi; kassirning foiz chegarasi Admin tomonidan belgilanadi. Nol summali invoysni kassir tasdiqlab yopadi.
9. Bir MKB-10 yozuvi va retsept faqat oʻz Encounter muallifi tomonidan kiritiladi.

## 6. Huquqlar

| | Bemor | Registratura | Laborant | Shifokor | Kassir | Bosh shifokor | Admin |
|---|---|---|---|---|---|---|---|
| Aloqa maʼlumoti | oʻziniki | ha | F.I.Sh., yosh, jins | oʻz bemori | F.I.Sh. | ha | ha |
| Tashxis, retsept | oʻziniki | yoʻq | yoʻq | oʻz bemori | yoʻq | sabab bilan | yoʻq |
| Tahlil natijasi | oʻziniki | yoʻq | oʻz buyurtmasi | oʻz bemori | yoʻq | sabab bilan | yoʻq |
| Xizmat va summa | oʻziniki | holati | yoʻq | yoʻq | ha | hisobot | hisobot |
| Foydalanuvchi, narx | yoʻq | yoʻq | yoʻq | yoʻq | yoʻq | yoʻq | ha |
| Audit | yoʻq | yoʻq | yoʻq | yoʻq | yoʻq | ha | ha (tibbiy mazmunsiz) |

**"Oʻz bemori":** faol Encounter yoki faol Referral bor. Kirish `AccessGrant` bilan ochiladi: qabul kunidan imzodan keyingi 30 kungacha; yoʻllanma yuborilgandan 30 kungacha. **[Taklif]** Shoshilinch kirish: sabab majburiy, 1 soat, bosh shifokorga xabar.

Ruxsat `core` da tekshiriladi, tibbiy jadvallarda PostgreSQL RLS ikkinchi toʻsiq. RLS oʻzgaruvchilari faqat tranzaksiya ichida (`SET LOCAL`).

## 7. Telegram

Bot bitta ish qiladi: toʻlovdan keyin qisqa hisobot yuboradi. **[Buyurtmachi]**

```
Oltin Vodiy klinikasi
Tashrif: 30.11.2026

Kirgan shifokorlar:
• Terapevt: Karimov A.
• Kardiolog: Saidova M.

Tahlil natijalari:
• Gemoglobin: 98 g/l (meʼyor 120–140) past
• Siydik tahlili: kutilmoqda

Jami: 150 000 soʻm, toʻlandi
```
(Ism va raqamlar namuna.)

**Ulash.** Kabinetdagi tugma yoki registratura/kassadagi QR: `t.me/BOT?start=TOKEN`. Token bir martalik, 15 daqiqa, bazada xeshi. Bot kontakt soʻraydi; `contact.user_id` yuboruvchiniki va raqam bemor (yoki vasiy) kartasidagi raqamga mos boʻlsa, bitta "Roziman" tugmasi bilan ulanadi. Bitta Telegram bir nechta oila aʼzosiga ulanishi mumkin, shu sabab bunday holda xabarda bemor ismi yoziladi.

**Yuborish.** Invoys `paid` boʻlgan tranzaksiyada vazifa yoziladi. Tashxis, xulosa va dori xabarga kirmaydi. Xabar 4096 belgidan oshsa, boʻlib yuboriladi. Toʻlov paytida tayyor boʻlmagan tahlil tasdiqlangach, xuddi shu bot orqali alohida yuboriladi **[Taklif]**.

**Cheklov [Taklif].** Bosh shifokor ayrim tahlil turlarini "Telegramga yuborilmaydi" deb belgilashi mumkin. Bunday tahlil nomi ham, natijasi ham xabarga kirmaydi.

**Rozilik.** Yuborishdan oldin qayta tekshiriladi. Rozilik yoki ulanish boʻlmasa `skipped`, kassir buni koʻradi. `/stop` rozilikni bekor qiladi. Boshqa buyruq yoʻq.

**Ishonchlilik.** Takrorlanmas kalit (`visit_report:{id}`, `lab_result:{id}:{versiya}`). 429: Telegram aytgan vaqt kutiladi. 5xx/tarmoq: 5 urinish. 403 (bloklangan): qayta urinilmaydi, ulanish nofaol. Yakuniy xato Admin roʻyxatiga tushadi. Uzilishda xabar kamdan-kam ikki marta borishi mumkin.

## 8. Xavfsizlik

- Xodim: parol (argon2id) + TOTP. Bemor: telefon + OTP (6 raqam, 5 daqiqa, 5 urinish, yuborishda cheklov). Javob raqam bazada bor-yoʻqligini oshkor qilmaydi.
- Tashxis, xulosa, natija, retsept, fayl: AES-256-GCM, kalit versiyali va bazadan tashqarida, yozuv id si AAD. Bu maydonlarda SQL qidiruv yoʻq.
- AuditLog: kim, qachon, kimning, nima, sabab. Koʻrish ham yoziladi. Ilova roli faqat qoʻsha oladi. Tibbiy matn auditga yozilmaydi.
- Loglarda, navbat vazifalarida va xato xabarlarida tibbiy matn yoʻq, faqat id.
- Server tomonda validatsiya, CSRF, CSP, rate limit, fayl turi/hajmi tekshiruvi. Maxfiy kalitlar `.env` da, repoga kirmaydi.
- Shifrlangan zaxira, tiklash sinovi. Kalit zaxiradan alohida saqlanadi.
- MVP sinovidan oldin haqiqiy bemor kiritilmaydi.

## 9. Interfeys

Mobile-first, koʻk/firuza, koʻp oq joy. Panellar ixcham, klaviatura bilan ishlaydi. Ommaviy saytda adras oʻrniga tushunarli shifokor qabuli rasmi (buyurtmachi soʻragan).

```
SHIFOKOR
Navbat            | Aliyeva N., 45 yosh        Yoʻllanma: terapevt
> 09:30 Aliyeva   | Tarix: xulosa  tahlil  dori  | Bugungi qabul
  10:00 Karimov   | 30.11 Qon tahlili            | Shikoyat [      ]
                  |  Gemoglobin 98 past 120-140  | Tashxis  [MKB-10]
                  | 30.11 Terapevt xulosasi      | Dori     [+ qoʻshish]
                  |                              | [Yoʻllanma] [Imzolash]
KASSA
Aliyeva N.   Tashrif 1042        Telegram: ulangan
 Terapevt qabuli       100 000
 Qon tahlili            60 000
 Chegirma              -10 000   sababi: ...
 Jami                  150 000   [Naqd] [Karta]   [Toʻlovni qabul qilish]
```
Raqamlar namuna. F.I.Sh. ham soxta.

## 10. Bosqichlar

| Bosqich | Natija | Tayyorlik sharti |
|---|---|---|
| 0 | Docker Compose, baza, CI, sayt koʻchirildi | Bitta buyruq bilan ishga tushadi |
| 1 | Rollar, OTP, 2FA, audit, rozilik | Har rol uchun ruxsat va taqiq testi |
| 2 | Bemor, jadval, yozilish, Visit | Parallel ikki yozuvdan biri rad etiladi |
| 3 | Navbat, tarix, tashxis, retsept, yoʻllanma | Yoʻllanmasiz kardiolog rad etiladi, rad auditda |
| 4 | Laboratoriya | Laborant tashxisni koʻrmaydi; meʼyor yosh/jins boʻyicha |
| 5 | Kassa, qaytarish, smena | Takror bosilganda bitta toʻlov |
| 6 | Telegram: ulash va qisqa hisobot | Roziliksiz yuborilmaydi; xabarda tashxis va dori yoʻq; 403/429/5xx testlari |
| MVP | 3-boʻlimdagi yoʻl e2e | Xavfsizlik tekshiruvi, zaxiradan tiklash |
| 7 | Payme/Click, fiskal chek, DMED, uskunalar, hisobotlar | Har biri sinov muhitida |

Har bosqich: testlar, README, ishga tushirish yoʻriqnomasi.

## 11. Ochiq masalalar

| Masala | Kim | Qachongacha |
|---|---|---|
| DMED: ulanganmi, yagona elektron karta va retsept talablari | Klinika, UZINFOCOM | 7-bosqichgacha; soʻrovni hozir yuborish maʼqul |
| Server joyi, Telegramga uzatish va rozilik matni | Yurist | Haqiqiy bemor kiritilishidan oldin |
| Fiskal chek | Buxgalter | Kassa ishga tushishidan oldin |
| SMS provayder | Klinika | MVP sinovigacha |
| Xizmat, narx, shifokor, jadval, tahlil meʼyorlari | Klinika, bosh shifokor | 2 va 4-bosqichgacha |
| Bot nomi va tokeni | Klinika | 6-bosqichgacha; token chatga yozilmaydi, `.env` ga |
| Filial, xodim, bemor soni | Klinika | Server tanlashgacha |
