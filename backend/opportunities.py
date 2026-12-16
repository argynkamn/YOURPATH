
"""Мүмкіндіктер каталогы: 12 бағдарлама, API және сақталғандар."""

from datetime import date, datetime, timezone
from typing import Optional
from fastapi import Depends, Header, HTTPException


COLS = (
    "id title category organization country city short_description "
    "full_description benefits eligibility age_requirement "
    "education_requirement language_requirement required_documents "
    "cost funding_type start_date end_date deadline duration format "
    "status source_url application_url country_code age_groups "
    "keywords goal stages opens_at action conditions"
).split()


def tokens(value):
    return (value or "").split()


def p(*values, **extra):
    keys = (
        "id category title organization country country_code format "
        "status funding_type cost short_description full_description "
        "eligibility source_url action keywords"
    ).split()

    return {
        **dict(zip(keys, values)),
        **extra
    }


SEED = [
    p(
        1,
        "course",
        "IELTS Ready : Free IELTS Preparation",
        "British Council",
        "Халықаралық",
        "other",
        "online",
        "open",
        "free",
        "Тегін базалық дайындық",
        "IELTS-тің төрт бөлімі бойынша материалдар, тесттер және вебинарлар.",
        "Listening, Reading, Writing, Speaking дағдыларына арналған British Council платформасы. Academic және General Training.",
        "Жас, білім деңгейі немесе азаматтық бойынша шектеулер ресми бетте көрсетілмеген. IELTS емтиханына (Academic немесе General Training) дайындалғысы келетін кез келген адамға арналған.",
        "https://takeielts.britishcouncil.org/prepare/ielts-ready",
        "Курсқа өту",
        "ielts тіл language free courses",
        conditions="Платформада тіркелу және интернетке қосылу қажет. Базалық IELTS Ready тестке жазылмай-ақ тегін; Premium нұсқасы British Council арқылы тестке жазылғанда беріледі.",
        benefits="Сынақ тесттері, вебинарлар, кейбір тапсырмаларға AI кері байланысы, прогресті бақылау. Premium тестке жазылғандарға беріледі.",
        language_requirement="Ағылшын тілі",
        duration="Өз қарқынымен"
    ),

    p(
        2,
        "contest",
        "NU International Olympiad 2027",
        "Nazarbayev University",
        "Қазақстан",
        "kz",
        "online offline",
        "open",
        "unknown",
        "Құны көрсетілмеген",
        "10–12 сынып оқушыларына арналған халықаралық интеллектуалдық олимпиада.",
        "Бағыттары: AI & Critical Thinking, Global Challenges. Онлайн іріктеу және офлайн финал.",
        "10–12 сынып оқушылары (қазақстандық және шетелдік).",
        "https://io.nu.edu.kz/",
        "Олимпиадаға тіркелу",
        "olympiad ai",
        city="Астана",
        deadline="2027-02-10T23:59+05:00",
        benefits="1–3 орын: NU-де оқуға қаржылық қолдау мүмкіндігі және демеушілер сыйлықтары (шарты ресми ережеде).",
        language_requirement="Ағылшын тілі",
        education_requirement="10–12 сынып",
        stages="I кезең: 2027 ж. 15 ақпан аптасы. II кезең: 2027 ж. 27–28 наурыз."
    ),

    p(
        3,
        "intern",
        "IAESTE International Internships",
        "IAESTE",
        "100-ден астам мемлекет",
        "other",
        "online offline",
        "open",
        "unknown",
        "Төлем нақты ұсынысқа байланысты (көбі ақылы тағылымдама)",
        "STEM, инженерия, IT және сәулет студенттеріне шетелдік тағылымдамалар.",
        "Computer Science, Software, Civil, Electrical Engineering, Architecture, Mathematics, Natural Sciences. Қазақстандық студенттің қатыса алатынын тіркелгеннен кейін тексеріңіз.",
        "Сәйкес мамандық студенті; өз еліңіздегі IAESTE комитетінің талаптары.",
        "https://iaeste.org/students",
        "Тағылымдамаларды қарау",
        "internship stem architecture it switzerland швейцария",
        application_url="https://iaeste.org/internships",
        education_requirement="Университет студенті"
    ),

    p(
        4,
        "summer",
        "Understanding Modern Architecture through Digital Solutions 2027",
        "Sapienza University of Rome, CITERA",
        "Италия",
        "it",
        "offline",
        "open",
        "paid scholarship",
        "€700 (2027 ж. 31 қаңтарға дейін); шәкіртақылар бар",
        "Заманауи архитектуралық мұраны цифрлық технологиялармен зерттеу.",
        "GIS, Photogrammetry, Laser Scanning, BIM/HBIM, Digital Twin. 30 академиялық сағат, 5 ECTS. Шәкіртақының қолжетімділігін тексеріңіз.",
        "Архитектура/инженерия студенттері, магистранттар, докторанттар, мамандар.",
        "https://citera.web.uniroma1.it/en/summer-school-2027",
        "Жазғы мектепке өтінім беру",
        "architecture summer school scholarship design",
        city="Рим",
        application_url="https://forms.gle/cWaa3S7MP8BF8xgA7",
        language_requirement="Ағылшын тілі",
        duration="30 сағат (2027 ж. шілденің екінші жартысы)"
    ),

    p(
        5,
        "program",
        "Erasmus+ Student Mobility",
        "European Commission",
        "Еуропа және серіктес елдер",
        "other",
        "offline mixed",
        "unknown",
        "partial",
        "Кейбір түрлеріне грант; мөлшерін университет анықтайды",
        "Еуропа университеттерінде академиялық алмасу бағдарламасы.",
        "Бірыңғай өтінім формасы жоқ: университетіңіздің халықаралық байланыстар бөліміне жүгініңіз.",
        "Erasmus+ қатысушысы университетте оқу, ішкі конкурс, қабылдаушы университет талаптары.",
        "https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/studying-abroad",
        "Бағдарлама туралы білу",
        "exchange алмасу scholarship germany германия",
        education_requirement="Бакалавриат, магистратура, докторантура",
        duration="2–12 ай; қысқа түрі 5–30 күн",
        stages="Университеттің ішкі іріктеуі"
    ),

    p(
        6,
        "volunteer",
        "UN Online Volunteering",
        "United Nations Volunteers (UNV)",
        "Халықаралық",
        "other",
        "online",
        "open",
        "free",
        "Тегін; жалақы төленбейді",
        "Халықаралық ұйымдарға қашықтан волонтерлік көмек.",
        "Graphic Design, Translation, Research, Social Media, Writing, IT Support, Communication.",
        "UNV платформасында тіркелу, тапсырма талаптарына сай болу.",
        "https://www.unv.org/become-online-volunteer",
        "Волонтерлік тапсырмаларды қарау",
        "volunteer design it",
        application_url="https://app.unv.org/",
        age_requirement="18 жастан",
        age_groups="18-20 21-25 26+",
        duration="12 аптаға дейін, аптасына 20 сағатқа дейін",
        benefits="Электрондық алғыс сертификаты"
    ),

    p(
        7,
        "course",
        "CS50's Introduction to Programming with Python",
        "Harvard University",
        "АҚШ",
        "us",
        "online",
        "open",
        "free",
        "Тегін оқуға болады; edX сертификаты ақылы болуы мүмкін",
        "Жаңадан бастаушыларға арналған Python курсы.",
        "Functions, Conditionals, Loops, Exceptions, Libraries, File I/O, Unit Tests, OOP.",
        "Тәжірибе міндетті емес.",
        "https://cs50.harvard.edu/python/",
        "Курсқа өту",
        "python programming it free courses",
        duration="9 апта, аптасына 3–9 сағат",
        benefits="Тапсырмалар мен жобадан кемінде 70% болса, тегін CS50 Certificate"
    ),

    p(
        8,
        "contest",
        "Saint-Gobain Architecture Student Contest 2027",
        "Saint-Gobain",
        "Испания (халықаралық)",
        "es",
        "unknown",
        "open",
        "unknown",
        "Қатысу құны көрсетілмеген; жүлде қоры €12 500",
        "Архитектура студенттеріне тұрақты даму бағытындағы жоба конкурсы.",
        "Madrid Nuevo Norte: денсаулық сақтау және қарттарға арналған ғимарат, мұраны жаңғырту, 1,2 км жасыл дәліз.",
        "Архитектура студенттері.",
        "https://www.saint-gobain.com/en/news/saint-gobain-architecture-student-contest-2027",
        "Конкурсқа қатысу",
        "architecture design contest",
        city="Мадрид",
        deadline="2027-03-31T12:00+02:00"
    ),

    p(
        9,
        "contest",
        "IEOx Essay Challenge 2026/27",
        "International Economics Olympiad",
        "Халықаралық",
        "other",
        "online",
        "open",
        "unknown",
        "Құны көрсетілмеген",
        "Оқушыларға арналған Climate Economics эссе байқауы.",
        "Климат экономикасы, тұрақты қаржы, көміртек нарығы. Жеке немесе 3 адамға дейінгі командамен.",
        "Орта және жоғары сынып оқушылары.",
        "https://tools.ieo-official.org/essaychallenge",
        "Эссе байқауына қатысу",
        "essay economics business",
        deadline="2026-12-15T23:59+00:00",
        age_requirement="2027 ж. 30 маусымда 20 жасқа толмаған",
        age_groups="u18 18-20",
        language_requirement="Ағылшын тілі",
        required_documents="Abstract 250–400 сөз, мәтін 1500–2000 сөз; DOCX/ODT, APA; файлда аты-жөні мен мектеп болмауы керек.",
        stages="Үздік 40: 25–31.12.2026. Үздік 5: 31.01.2027. Семинар: 16.02.2027."
    ),

    p(
        10,
        "course",
        "Google UX Design Professional Certificate",
        "Google / Coursera",
        "Халықаралық",
        "other",
        "online",
        "open",
        "paid",
        "Coursera жазылымы (аймаққа байланысты)",
        "UX зерттеуден прототип пен тестілеуге дейінгі сертификаттық бағдарлама.",
        "UX Research, Wireframing, Prototyping, Figma, Usability Testing. Financial Aid мүмкіндігін тексеріңіз.",
        "Тәжірибе мен жоғары білім міндетті емес.",
        "https://www.coursera.org/professional-certificates/google-ux-design",
        "Курсқа жазылу",
        "design ux ui courses",
        duration="Шамамен 6 ай, аптасына 10 сағат",
        language_requirement="Ағылшын тілі",
        benefits="Сертификат және портфолио жобалары"
    ),

    p(
        11,
        "summer",
        "STIMA Summer School : Engineering Beyond Boundaries",
        "University of Padua",
        "Италия",
        "it",
        "offline",
        "open",
        "paid",
        "€500; серіктестерге 20%, ARQUS студенттеріне 50% жеңілдік (орын шектеулі)",
        "Инженерия мен инновацияны біріктіретін 8 күндік жазғы мектеп.",
        "3 ECTS. Бағаға тұру, экскурсия, Падуя–Кортина трансфері, бағдарламадағы түскі және кешкі ас кіреді.",
        "Industrial Engineering және жақын мамандықтардың бакалавриат студенттері.",
        "https://www.unipd.it/en/engineering-beyond-boundaries",
        "Жазғы мектепке өтінім беру",
        "engineering summer school",
        opens_at="2026-11-16T00:00+00:00",
        deadline="2027-03-16T23:59+00:00",
        start_date="2027-07-18",
        end_date="2027-07-25",
        duration="8 күн",
        education_requirement="Бакалавриат"
    ),

    p(
        12,
        "intern",
        "AIESEC Global Talent : Marketing Intern",
        "AIESEC",
        "Ұсынысқа байланысты (АҚШ визасы туралы ақпарат бар)",
        "other",
        "offline",
        "open",
        "paid",
        "$1000; тұру және күніне 2 рет тамақ; жол мен компьютер кірмейді",
        "Маркетинг пен цифрлық коммуникация бойынша тағылымдама.",
        "SMM, контент, дизайн, кампаниялар. Шарттар мен дедлайн тек осы нақты слотқа қатысты.",
        "Marketing немесе Design бағыты, Digital Marketing дағдылары.",
        "https://aiesec.org/opportunity/global-talent/1341960",
        "Тағылымдамаға өтінім беру",
        "internship marketing design",
        deadline="2026-12-27T23:59+00:00",
        start_date="2026-12-28",
        end_date="2027-06-20",
        education_requirement="Бакалавриат",
        language_requirement="Ағылшын тілі",
        required_documents="Виза және медициналық сақтандыру қажет"
    ),
]


def seed(db):
    if len(COLS) != len(set(COLS)):
        raise RuntimeError("COLS ішінде қайталанатын баған бар")

    if len(SEED) != 12:
        raise RuntimeError(
            f"Күтілген бағдарлама саны 12, табылғаны: {len(SEED)}"
        )

    required = (
        "id",
        "title",
        "category",
        "organization",
        "short_description",
        "full_description",
        "status"
    )

    date_columns = (
        "start_date",
        "end_date",
        "last_verified"
    )

    timestamp_columns = (
        "deadline",
        "opens_at"
    )

    prepared = []

    for index, item in enumerate(SEED, start=1):
        missing = [
            column
            for column in required
            if item.get(column) is None
            or (
                isinstance(item.get(column), str)
                and not item[column].strip()
            )
        ]

        if missing:
            raise RuntimeError(
                f"SEED[{index}] missing required opportunity fields: "
                f"{', '.join(missing)}"
            )

        row = dict(item)

        for column in date_columns:
            value = row.get(column)

            if value is not None and not isinstance(value, date):
                row[column] = date.fromisoformat(value)

        for column in timestamp_columns:
            value = row.get(column)

            if value is not None and not isinstance(value, datetime):
                row[column] = datetime.fromisoformat(value)

            if row.get(column) is not None and row[column].tzinfo is None:
                raise RuntimeError(
                    f"SEED[{index}].{column} must include a timezone"
                )

        prepared.append(row)

    placeholders = ", ".join(["%s"] * len(COLS))

    updates = ", ".join(
        f"{column} = EXCLUDED.{column}"
        for column in COLS
        if column != "id"
    )

    insert_sql = (
        f"INSERT INTO opportunities ({', '.join(COLS)}) "
        f"VALUES ({placeholders}) "
        f"ON CONFLICT (id) DO UPDATE SET {updates}"
    )

    with db() as cur:
        for item in prepared:
            values = [
                item.get(column)
                for column in COLS
            ]

            if (
                len(values) != len(COLS)
                or insert_sql.count("%s") != len(values)
            ):
                raise RuntimeError(
                    "SQL placeholders пен мәндер саны сәйкес емес"
                )

            cur.execute(insert_sql, values)

        cur.execute("""
            SELECT setval(
                pg_get_serial_sequence('opportunities', 'id'),
                GREATEST(
                    COALESCE(
                        (SELECT MAX(id) FROM opportunities),
                        1
                    ),
                    1
                ),
                EXISTS (
                    SELECT 1 FROM opportunities
                )
            )
        """)


def status_of(row, now):
    if row["deadline"] and row["deadline"] < now:
        return "closed"

    if row["opens_at"] and row["opens_at"] > now:
        return "soon"

    return "open" if row["deadline"] else row["status"]


def register(app, db, current_user, token_hash):

    def load(where="", args=()):
        with db() as cur:
            cur.execute(
                "SELECT * FROM opportunities " + where,
                args
            )

            rows = cur.fetchall()

        now = datetime.now(timezone.utc)

        return [
            {
                **r,
                "status": status_of(r, now)
            }
            for r in rows
        ]

    def saved_ids(user):
        with db() as cur:
            cur.execute(
                """
                SELECT opportunity_id
                FROM user_saved_opportunities
                WHERE user_id = %s
                """,
                (user["id"],)
            )

            return [
                r["opportunity_id"]
                for r in cur.fetchall()
            ]

    def one(oid):
        rows = load(
            "WHERE id = %s",
            (oid,)
        )

        if not rows:
            raise HTTPException(
                404,
                {"message": "Бағдарлама табылмады"}
            )

        return rows[0]

    @app.get("/api/opportunities")
    def listing(
        q: str = "",
        category: str = "",
        country: str = "",
        funding: str = "",
        format: str = "",
        status: str = "",
        age: str = "",
        sort: str = "open"
    ):

        def match(r):
            text = " ".join(
                str(r[k] or "")
                for k in (
                    "title",
                    "organization",
                    "country",
                    "city",
                    "category",
                    "short_description",
                    "full_description",
                    "cost",
                    "funding_type",
                    "keywords"
                )
            ).lower()

            groups = tokens(r["age_groups"]) or ["none"]

            return (
                all(w in text for w in q.lower().split())
                and (not category or r["category"] == category)
                and (not country or r["country_code"] == country)
                and (
                    not funding
                    or funding in tokens(r["funding_type"])
                    or (
                        funding == "unknown"
                        and not tokens(r["funding_type"])
                    )
                )
                and (
                    not format
                    or format in tokens(r["format"])
                )
                and (
                    not status
                    or r["status"] == status
                )
                and (
                    not age
                    or age in groups
                )
            )

        far = datetime.max.replace(tzinfo=timezone.utc)

        keys = {
            "open": lambda r: (
                {
                    "open": 0,
                    "soon": 1,
                    "unknown": 2,
                    "closed": 3
                }.get(r["status"], 2),
                r["id"]
            ),

            "deadline": lambda r: (
                r["status"] == "closed",
                r["deadline"] or far
            ),

            "new": lambda r: (
                -r["created_at"].timestamp(),
                -r["id"]
            ),

            "alpha": lambda r: r["title"].lower()
        }

        return {
            "items": sorted(
                filter(match, load()),
                key=keys.get(sort, keys["open"])
            )
        }

    @app.get("/api/opportunities/saved")
    def saved(authorization: Optional[str] = Header(default=None)):
        # Authenticate and fetch saved opportunities in one database connection.
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail={"message": "Жүйеге кіру қажет"})

        with db() as cur:
            cur.execute(
                """
                SELECT u.id AS _authenticated_user_id, o.*
                FROM sessions AS s
                JOIN users AS u ON u.id = s.user_id
                LEFT JOIN user_saved_opportunities AS saved
                    ON saved.user_id = u.id
                LEFT JOIN opportunities AS o
                    ON o.id = saved.opportunity_id
                WHERE s.token_hash = %s
                  AND s.expires_at > now()
                """,
                (token_hash(authorization[7:]),)
            )
            rows = cur.fetchall()

        if not rows:
            raise HTTPException(
                status_code=401,
                detail={"message": "Сессия аяқталды, қайта кіріңіз"}
            )

        now = datetime.now(timezone.utc)
        items = [
            {**row, "status": status_of(row, now)}
            for row in rows
            if row["id"] is not None
        ]
        ids = [row["id"] for row in items]
        return {"ids": ids, "items": items}

    @app.get("/api/opportunities/saved/count")
    def count(user=Depends(current_user)):
        # COUNT(*) avoids loading every saved ID into Python.
        with db() as cur:
            cur.execute(
                """
                SELECT COUNT(*) AS count
                FROM user_saved_opportunities
                WHERE user_id = %s
                """,
                (user["id"],)
            )
            row = cur.fetchone()
        return {"count": row["count"]}

    @app.get("/api/opportunities/{oid}")
    def detail(oid: int):
        return one(oid)

    @app.post("/api/opportunities/{oid}/save")
    def save(
        oid: int,
        user=Depends(current_user)
    ):
        one(oid)

        with db() as cur:
            cur.execute(
                """
                INSERT INTO user_saved_opportunities (
                    user_id,
                    opportunity_id
                )
                VALUES (%s, %s)
                ON CONFLICT DO NOTHING
                """,
                (user["id"], oid)
            )

        return {
            "message": "Сақталды"
        }

    @app.delete("/api/opportunities/{oid}/save")
    def unsave(
        oid: int,
        user=Depends(current_user)
    ):
        with db() as cur:
            cur.execute(
                """
                DELETE FROM user_saved_opportunities
                WHERE user_id = %s
                AND opportunity_id = %s
                """,
                (user["id"], oid)
            )

        return {
            "message": "Сақталғандардан алынды"
        }
