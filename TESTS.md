# Тестування DocFlow

Налаштовані автоматичні тести та аналіз code coverage для обох частин проєкту.

## Frontend тести (React/TypeScript)

### Запуск тестів
```bash
cd frontend && npm test
```

### Запуск з перегляданням змін (watch mode)
```bash
cd frontend && npm test:watch
```

### Генерування звіту про code coverage
```bash
cd frontend && npm run test:coverage
```

**Результат**: Звіт генерується у папці `frontend/coverage/`. Відкрийте `coverage/lcov-report/index.html` у браузері для деталізованого аналізу.

### Що тестується
- ✅ `Login.tsx` — форма авторизації (2 тести)
- ✅ `Devices.tsx` — рендеринг списку техніки та елементів (1 тест)

---

## Backend тести (Node.js/TypeScript)

### Запуск тестів
```bash
cd backend && npm test
```

### Запуск з перегляданням змін (watch mode)
```bash
cd backend && npm test:watch
```

### Генерування звіту про code coverage
```bash
cd backend && npm run test:coverage
```

**Результат**: Звіт генерується у папці `backend/coverage/`.

### Що тестується
- ✅ `db-rules.ts` — бізнес-логіка БД (3 тести):
  1. **trg_prevent_invalid_assignment** — перевірка, що система блокує видачу техніки зі статусом `IN_REPAIR/RETIRED`
  2. **sp_transfer_device_with_act** — перевірка передачі техніки (оновлення статусу + створення акту)
  3. **fn_get_user_device_count** — перевірка отримання кількості техніки користувача

---

## Load тесты (k6)

### Встановлення k6
```bash
# Windows (Chocolatey)
choco install k6

# Або завантажте з https://k6.io/docs/getting-started/installation/
```

### Запуск тесту навантаження
```bash
cd backend && k6 run load-tests/devices-load-test.js
```

### Запуск з кастомною URL
```bash
k6 run -e BASE_URL=http://localhost:3000 backend/load-tests/devices-load-test.js
```

### Конфігурація
- **50 віртуальних користувачів** (VU)
- **30 секунд** тривалості
- **GET запити** на `/api/devices`
- Перевірка: стан 200 + час відповіді < 1000ms

**Результат**: Консольний звіт з метриками:
- Успішних запитів
- Помилок
- Часу відповіді (мін, макс, середній)
- Помилків при перевірці (http_req_failed)

---

## Пороги покриття (Coverage Thresholds)

Обидві сторони налаштовані на **50% покриття** для:
- Гілок (branches)
- Функцій (functions)
- Строк (lines)
- Виразів (statements)

Якщо покриття впадає нижче, Jest завершить роботу з помилкою.

---

## Скріншоти для звіту

### 1. Frontend тести
```bash
cd frontend && npm test
```
Результат у консолі:
```
PASS  src/__tests__/login.test.tsx
PASS  src/__tests__/devices.test.tsx

Test Suites: 2 passed, 2 total
Tests:       2 passed, 2 total
```

### 2. Frontend coverage
```bash
cd frontend && npm run test:coverage
```
Результат у консолі + HTML звіт у `frontend/coverage/lcov-report/index.html`

### 3. Backend тести
```bash
cd backend && npm test
```
Результат у консолі:
```
PASS  src/__tests__/db-rules.test.ts
  DB business rules tests
    ✓ trg_prevent_invalid_assignment: throws error...
    ✓ sp_transfer_device_with_act: updates device...
    ✓ fn_get_user_device_count: returns amount...

Test Suites: 1 passed, 1 total
Tests:       3 passed, 3 total
```

### 4. Backend coverage
```bash
cd backend && npm run test:coverage
```
Результат у консолі + HTML звіт у `backend/coverage/lcov-report/index.html`

### 5. Load тест (k6)
```bash
k6 run backend/load-tests/devices-load-test.js
```
Результат у консолі з метриками навантаження та графіками.

---

## Структура файлів

```
DocFlow/
├── frontend/
│   ├── jest.config.cjs              ← Jest конфіг з coverage
│   ├── src/
│   │   ├── __tests__/
│   │   │   ├── login.test.tsx       ← Тест форми авторизації
│   │   │   └── devices.test.tsx     ← Тест списку техніки
│   │   └── test/
│   │       └── setupTests.ts        ← Налаштування тестів
│   └── package.json                 ← Скрипти: npm test, npm run test:coverage
│
├── backend/
│   ├── jest.config.cjs              ← Jest конфіг з coverage
│   ├── src/
│   │   ├── __tests__/
│   │   │   └── db-rules.test.ts     ← Тести DB логіки
│   │   ├── db-rules.ts              ← Функції для тестування
│   │   └── index.ts
│   ├── load-tests/
│   │   └── devices-load-test.js     ← k6 скрипт навантаження
│   └── package.json                 ← Скрипти: npm test, npm run test:coverage
│
└── TESTS.md                          ← Цей файл
```

---

## Видалення coverage папок

Якщо потрібно очистити старі звіти:
```bash
# Frontend
rm -r frontend/coverage

# Backend
rm -r backend/coverage
```

---

## Додаткові команди

### Запуск всіх тестів разом
```bash
cd frontend && npm test && cd ../backend && npm test
```

### Запуск з детальним логуванням
```bash
npm test -- --verbose
```

### Запуск конкретного тесту
```bash
npm test -- --testNamePattern="Login form"
```

---

**Готово до подання звіту! 📊**
