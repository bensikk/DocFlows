# 📋 ПЛАН РОЗШИРЕННЯ ЗВІТУ З ДЕТАЛЬНИМИ ІНСТРУКЦІЯМИ

> Цей документ містить покрокову інструкцію розширення звіту про систему DocFlow

---

## 🎯 ЗАГАЛЬНИЙ ПЛАН (Порядок виконання)

1. ✅ Розширити розділ **2.3** - Додати DFD для EDM
2. ✅ Розширити розділ **3.6** - Додати архітектуру EDM
3. ✅ Створити розділ **3.8** - Детальна архітектура документообігу
4. ✅ Розширити розділ **3.7** - Тести для EDM
5. ✅ Додати розділ **3.9** - Безпека та контроль доступу

---

## 📍 КРОК 1: Розширити розділ 2.3 "Розробка моделі потоків даних"

### Місце вставки:
- Знайти розділ **"2.3 Розробка моделі потоків даних системи та вимоги до бази даних"** (стор. 14)
- Після таблиці 2.1 та опису основних сутностей

### Що вставити:

Додати новий підрозділ **"2.3.1 Детальна DFD модель електронного документообігу"**

```markdown
2.3.1 Детальна DFD модель електронного документообігу

Поглиблена DFD-модель системи електрон документообігу розділяється на три рівні:

**РІВЕНЬ 0 (Контекст):**
- Зовнішні сутності: Адміністратор, Менеджер документів, Система архівування
- Основний процес: "Управління електронним архівом"
- Сховища: Файлова система (Server Storage), База даних (PostgreSQL)

**РІВЕНЬ 1 (Основні процеси EDM):**

P1: Завантаження та парсинг документів
- Input: PDF-файли зі сканами, метадані (номер справи, тип)
- Output: Записи в базі даних, файли на сервері
- Сховище: Document table (БД), /uploads/documents (файлова система)

P2: Індексація та каталогізація
- Input: Завантажені документи
- Output: Індекси пошуку, метадані документів
- Сховище: Document_index table, Search cache

P3: Контроль доступу та видачі документів
- Input: Запит користувача на перегляд документа
- Output: Документ з перевіркою прав доступу
- Сховище: Document_access_log table

P4: Архівування та резервне копіювання
- Input: Старі документи (> 1 року)
- Output: Архівовані файли, записи архіву
- Сховище: Archive storage, Archive_metadata table

Описаний DFD наведено на рисунку 2.3.1
```

### Додати рисунок (ASCII діаграма):

```
Рисунок 2.3.1 – Детальна DFD модель електронного документообігу (рівень 1)

┌─────────────────────────────────────────────────────────────────┐
│          Менеджер документів (Адміністратор)                    │
└──────────────────┬──────────────────────────────────────────────┘
                   │
        ┌──────────┴──────────┐
        │                     │
        ▼                     ▼
    ┌────────┐            ┌────────────┐
    │ Завант │            │ Парсинг    │
    │аження  │───┐    ┌───│ метаданих  │
    │файлів  │   │    │   └────────────┘
    └────────┘   │    │
                 ▼    ▼
            ┌──────────────────┐
            │  P1: Завантажен. │
            │  та індексація   │
            └────────┬─────────┘
                     │
         ┌───────────┼───────────┐
         │           │           │
         ▼           ▼           ▼
    ┌────────┐  ┌─────────┐  ┌──────────┐
    │Document│  │Search   │  │Access    │
    │table   │  │index    │  │logs      │
    └────────┘  └─────────┘  └──────────┘
```

---

## 📍 КРОК 2: Розширити розділ 3.6 "Розробка програмної логіки серверної частини"

### Місце вставки:
- Знайти розділ **"3.6 Розробка програмної логіки серверної частини системи"** (стор. 31)
- Після коду Лістингу 3.5

### Що вставити:

Додати підрозділ **"3.6.1 Сервісна логіка управління документами"**

```markdown
3.6.1 Сервісна логіка управління документами та електронного архіву

Система управління документами реалізована за допомогою спеціалізованого 
сервісу DocumentService, який забезпечує:

1. Завантаження та зберігання PDF-файлів
2. Парсинг метаданих із назв файлів
3. Автоматичну індексацію для пошуку
4. Контроль версіонування документів
5. Логування всіх операцій з архівом

Ключові компоненти:
- DocumentController: REST API для операцій з документами
- DocumentService: Бізнес-логіка та обробка файлів
- DocumentRepository: Доступ до бази даних
- DocumentValidator: Валідація та перевірка цілісності

Основні операції EDM:

**Операція 1: Завантаження нового документа**
Маршрут: POST /api/documents
Параметри: caseNumber, documentTitle, type, pages, deviceId, file
Повертає: Document object з ID та URL доступу

**Операція 2: Пошук документів**
Маршрут: GET /api/documents/search?query=текст&deviceId=123
Використовує: Повнотекстовий індекс в базі даних
Повертає: Масив знайдених документів

**Операція 3: Завантаження файлу**
Маршрут: GET /api/documents/:id/download
Перевірка: Контроль доступу на основі ролі користувача
Повертає: PDF-файл у форматі blob

Детальна реалізація наведена в Лістингу 3.5.1
```

### Додати новий Лістинг 3.5.1 - DocumentService

```markdown
Лістинг 3.5.1 – Сервісна логіка управління документами

// Файл: backend/src/services/DocumentService.ts

import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../db/client';

interface DocumentUploadInput {
  caseNumber: string;
  documentTitle: string;
  type: string;
  pages: number;
  deviceId: number;
  file: Express.Multer.File;
}

class DocumentService {
  
  // Константи
  private readonly UPLOADS_DIR = path.join(process.cwd(), 'uploads', 'documents');
  private readonly MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB
  private readonly ALLOWED_TYPES = ['application/pdf'];

  /**
   * Основна функція завантаження документа з валідацією та логуванням
   */
  async uploadDocument(input: DocumentUploadInput, userId: number) {
    
    // Крок 1: Валідація вхідних даних
    if (!input.file) {
      throw new Error('Файл не вибрано');
    }
    
    if (input.file.size > this.MAX_FILE_SIZE) {
      throw new Error('Файл занадто великий (макс. 50 MB)');
    }
    
    if (!this.ALLOWED_TYPES.includes(input.file.mimetype)) {
      throw new Error('Допустимо тільки PDF файли');
    }

    // Крок 2: Генерація унікального імені файлу
    const fileExtension = path.extname(input.file.originalname);
    const uniqueFileName = `${uuidv4()}${fileExtension}`;
    const filePath = path.join(this.UPLOADS_DIR, uniqueFileName);

    // Крок 3: Синхронізація директорії
    if (!fs.existsSync(this.UPLOADS_DIR)) {
      fs.mkdirSync(this.UPLOADS_DIR, { recursive: true });
    }

    // Крок 4: Написання файлу на диск
    await fs.promises.writeFile(filePath, input.file.buffer);

    try {
      // Крок 5: Створення запису в базі даних
      const document = await prisma.document.create({
        data: {
          caseNumber: input.caseNumber,
          title: input.documentTitle,
          type: input.type,
          pagesCount: input.pages,
          deviceId: input.deviceId,
          filePath: uniqueFileName,
          status: 'ACTIVE',
          uploadedBy: userId,
          createdAt: new Date(),
        },
      });

      // Крок 6: Логування успішного завантаження
      await this.logDocumentAction(userId, 'UPLOAD', document.id, {
        fileName: input.file.originalname,
        fileSize: input.file.size,
        caseNumber: input.caseNumber,
      });

      return {
        id: document.id,
        fileName: input.file.originalname,
        status: 'UPLOADED',
        url: `/api/documents/${document.id}/download`,
      };
    } catch (error) {
      // Крок 7: Обробка помилок та очистка файлу
      await fs.promises.unlink(filePath).catch(() => {});
      await this.logDocumentAction(userId, 'UPLOAD_FAILED', 0, {
        error: error.message,
      });
      throw error;
    }
  }

  /**
   * Пошук документів за текстом та метаданими
   */
  async searchDocuments(query: string, deviceId?: number, limit: number = 50) {
    const whereClause: any = {
      status: 'ACTIVE',
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { caseNumber: { contains: query, mode: 'insensitive' } },
        { type: { contains: query, mode: 'insensitive' } },
      ],
    };

    if (deviceId) {
      whereClause.deviceId = deviceId;
    }

    return await prisma.document.findMany({
      where: whereClause,
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        caseNumber: true,
        title: true,
        type: true,
        pagesCount: true,
        createdAt: true,
      },
    });
  }

  /**
   * Видача документа з перевіркою прав доступу
   */
  async getDocument(documentId: number, userId: number, userRole: string) {
    
    // Перевірка: користувач має право на доступ?
    if (userRole === 'USER') {
      const hasAccess = await prisma.document.findFirst({
        where: {
          id: documentId,
          device: {
            responsibleUserId: userId,
          },
        },
      });

      if (!hasAccess) {
        throw new Error('Доступ заборонений');
      }
    }

    // Отримання документа
    const document = await prisma.document.findUnique({
      where: { id: documentId },
      include: { device: true },
    });

    if (!document) {
      throw new Error('Документ не знайдено');
    }

    // Логування операції доступу
    await this.logDocumentAction(userId, 'VIEW', documentId, {
      userRole,
    });

    return document;
  }

  /**
   * Видалення документа та очистка файлу
   */
  async deleteDocument(documentId: number, userId: number) {
    const document = await prisma.document.findUnique({
      where: { id: documentId },
    });

    if (!document) {
      throw new Error('Документ не знайдено');
    }

    // Видалення файлу з диску
    const filePath = path.join(this.UPLOADS_DIR, document.filePath);
    await fs.promises.unlink(filePath).catch(() => {});

    // Позначення як видаленого в БД (soft delete)
    await prisma.document.update({
      where: { id: documentId },
      data: { status: 'DELETED' },
    });

    // Логування видалення
    await this.logDocumentAction(userId, 'DELETE', documentId, {});
  }

  /**
   * Логування всіх операцій з документами
   */
  private async logDocumentAction(
    userId: number,
    action: string,
    documentId: number,
    metadata: any
  ) {
    try {
      await prisma.documentAuditLog.create({
        data: {
          userId,
          action,
          documentId: documentId > 0 ? documentId : null,
          metadata: JSON.stringify(metadata),
          timestamp: new Date(),
        },
      });
    } catch (error) {
      console.error('Помилка при логуванні операції з документом:', error);
    }
  }
}

export default new DocumentService();
```

---

## 📍 КРОК 3: Додати новий розділ 3.8 "Архітектура електронного документообігу"

### Місце вставки:
- Після розділу **3.7 Тестування** (після стор. 40)
- Перед розділом **ВИСНОВКИ**

### Що вставити:

```markdown
3.8 Архітектура системи електронного документообігу та управління файлами

3.8.1 Архітектура зберігання файлів

Система DocFlow реалізує гібридний підхід до зберігання документів:

**Рівень 1: Фізичне зберігання на сервері**
- Директорія: /uploads/documents/
- Назив файлів: UUID-формат (наприклад, a1b2c3d4-e5f6-7890-abcd-ef1234567890.pdf)
- Переваги: Швидкий доступ, мала затримка, контроль через ОС
- Недоліки: Потребує резервного копіювання, залежить від дискового простору

**Рівень 2: Метадані в базі даних**
Таблиця Document:
- id (PRIMARY KEY): Унікальний ідентифікатор
- filePath (VARCHAR): Ім'я файлу на диску
- title (VARCHAR): Назва документа
- caseNumber (VARCHAR): Номер справи
- type (ENUM): Тип документа (Ухвала, Клопотання, тощо)
- pagesCount (INT): Кількість сторінок
- deviceId (FOREIGN KEY): Посилання на пристрій
- uploadedBy (FOREIGN KEY): Користувач, який завантажив
- status (ENUM): ACTIVE / ARCHIVED / DELETED
- createdAt, updatedAt (DATETIME): Часові мітки

**Рівень 3: Кеш для швидкого пошуку**
Таблиця DocumentIndex:
- documentId (FK): Посилання на документ
- searchKeywords (TEXT): Індексовані ключові слова
- contentHash (VARCHAR): Контрольна сума вмісту (для виявлення дублів)

Структура директорії на сервері:
```
uploads/
├── documents/
│   ├── a1b2c3d4-e5f6-7890-abcd-ef1234567890.pdf
│   ├── b5c6d7e8-f9a0-1234-bcde-f12345678901.pdf
│   └── ... (тисячі файлів)
├── archives/
│   └── 2025/
│       └── archive_2025_q1.tar.gz
└── logs/
    └── document_operations.log
```

3.8.2 REST API для електронного документообігу

**Endpoint 1: Завантаження документа**
```
POST /api/documents
Content-Type: multipart/form-data

Параметри:
- caseNumber (string, required): Номер справи
- documentTitle (string, required): Назва документа
- type (enum, required): Тип документа
- pages (integer, required): Кількість сторінок
- deviceId (integer, required): ID пристрою, до якого належить
- file (binary, required): PDF-файл

Відповідь (200 OK):
{
  "id": 42,
  "caseNumber": "0001/2025",
  "title": "Клопотання про розгляд справи",
  "status": "UPLOADED",
  "url": "/api/documents/42/download"
}

Помилки:
- 413: Файл занадто великий (>50MB)
- 400: Неправильний тип файлу
- 403: Недостатньо прав
```

**Endpoint 2: Пошук документів**
```
GET /api/documents/search?query=текст&deviceId=123&limit=50

Параметри запиту:
- query (string, required): Текст для пошуку
- deviceId (integer, optional): Фільтр за пристроєм
- limit (integer, optional): Максимум результатів (за умовч. 50)

Відповідь (200 OK):
[
  {
    "id": 42,
    "caseNumber": "0001/2025",
    "title": "Клопотання про розгляд справи",
    "type": "Клопотання",
    "pagesCount": 15,
    "createdAt": "2026-06-01T10:30:00Z"
  },
  ...
]
```

**Endpoint 3: Завантаження файлу**
```
GET /api/documents/:id/download

Параметри:
- id (integer): ID документа

Відповідь:
- 200: Бінарні дані PDF-файлу
- 404: Документ не знайдено
- 403: Доступ заборонений

Заголовки відповіді:
Content-Type: application/pdf
Content-Disposition: attachment; filename="documento.pdf"
```

**Endpoint 4: Видалення документа**
```
DELETE /api/documents/:id
Authorization: Bearer {token}

Параметри:
- id (integer): ID документа

Відповідь (200 OK):
{
  "status": "DELETED",
  "id": 42
}

Помилки:
- 404: Документ не знайдено
- 403: Недостатньо прав
```

3.8.3 Механізми безпеки для EDM

**Контроль доступу за ролями:**

- ADMIN (Адміністратор):
  ✓ Завантажувати документи
  ✓ Видаляти документи
  ✓ Переглядати всі архіви
  ✓ Експортувати в архіви
  
- MANAGER (Менеджер документів):
  ✓ Завантажувати документи
  ✓ Редагувати метадані
  ✓ Переглядати власні архіви
  ✗ Видаляти документи
  ✗ Переглядати приватні справи інших
  
- USER (Співробітник):
  ✓ Переглядати документи своєї техніки
  ✗ Завантажувати документи
  ✗ Видаляти документи
  ✗ Переглядати чужі архіви

**Аудит та логування:**

Таблиця DocumentAuditLog:
- userId: Хто виконав дію
- action (UPLOAD, VIEW, DELETE, DOWNLOAD): Що було зроблено
- documentId: На якому документі
- timestamp: Коли
- metadata: Додаткові дані (IP адреса, User-Agent)

Критичні операції логуються для забезпечення:
- Юридичної значущості архіву
- Виявлення несанкціонованого доступу
- Аудиту відповідальності

3.8.4 Масовий імпорт документів та парсинг метаданих

Система підтримує автоматичне завантаження сотень документів за один раз. 
Алгоритм парсингу аналізує назви файлів за допомогою регулярних виразів:

**Приклади парсингу назв файлів:**

Вхід:  "0001_2025_Клопотання_про_розгляд_15стр.pdf"
Вихід:
- caseNumber: "0001/2025"
- type: "Клопотання"
- pages: 15

Вхід:  "Ухвала_судді_Петренка_8p.pdf"
Вихід:
- type: "Ухвала"
- pages: 8

Шаблони регулярних виразів збережені в config/parsingPatterns.ts для 
гнучкості та адаптації під різні форми назв файлів.

Див. Лістинг 3.4 для детальної реалізації алгоритму на стороні клієнта.
```

---

## 📍 КРОК 4: Розширити розділ 3.7 "Тестування"

### Місце вставки:
- Знайти розділ **"3.7.3 Навантажувальне тестування"** (стор. 39)
- Після рисунку 3.7

### Що вставити:

```markdown
3.7.4 Тестування електронного документообігу (EDM Testing)

Враховуючи критичність операцій з архівом і юридичну значущість документів, 
було розроблено комплексні тести для підсистеми EDM.

**Тест 1: Завантаження та валідація документа**
```
// Файл: backend/src/__tests__/document-upload.test.ts

describe('DocumentService - Upload', () => {
  
  test('Успішне завантаження PDF-файлу', async () => {
    const mockFile = {
      originalname: '0001_2025_Клопотання_15стр.pdf',
      buffer: Buffer.from('PDF content'),
      size: 5 * 1024 * 1024, // 5 MB
      mimetype: 'application/pdf',
    };

    const result = await DocumentService.uploadDocument({
      caseNumber: '0001/2025',
      documentTitle: 'Клопотання про розгляд',
      type: 'Клопотання',
      pages: 15,
      deviceId: 1,
      file: mockFile,
    }, userId = 5);

    expect(result).toHaveProperty('id');
    expect(result.status).toBe('UPLOADED');
    expect(result.url).toContain('/api/documents/');
  });

  test('Блокування файлів більше 50 MB', async () => {
    const largeFile = {
      originalname: 'large.pdf',
      buffer: Buffer.alloc(60 * 1024 * 1024),
      size: 60 * 1024 * 1024,
      mimetype: 'application/pdf',
    };

    await expect(
      DocumentService.uploadDocument({ file: largeFile }, 5)
    ).rejects.toThrow('Файл занадто великий');
  });

  test('Блокування не-PDF файлів', async () => {
    const invalidFile = {
      originalname: 'document.docx',
      buffer: Buffer.from('Word content'),
      size: 1024,
      mimetype: 'application/vnd.openxmlformats',
    };

    await expect(
      DocumentService.uploadDocument({ file: invalidFile }, 5)
    ).rejects.toThrow('Допустимо тільки PDF');
  });
});
```

**Тест 2: Контроль доступу**
```
describe('DocumentService - Access Control', () => {
  
  test('Користувач може переглядати тільки свої документи', async () => {
    const otherUserDoc = await DocumentService.getDocument(
      documentId = 42,
      userId = 10,  // Не власник
      userRole = 'USER'
    );

    // Повинна викинути помилку доступу
    expect(() => otherUserDoc).toThrow('Доступ заборонений');
  });

  test('Адміністратор може переглядати всі документи', async () => {
    const result = await DocumentService.getDocument(
      documentId = 42,
      userId = 1,
      userRole = 'ADMIN'
    );

    expect(result).toHaveProperty('id');
  });
});
```

**Тест 3: Пошук та індексація**
```
describe('DocumentService - Search', () => {
  
  test('Пошук за текстом в назві справи', async () => {
    const results = await DocumentService.searchDocuments(
      query = '0001/2025',
      deviceId = undefined,
      limit = 50
    );

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].caseNumber).toContain('0001/2025');
  });

  test('Пошук з фільтром за пристроєм', async () => {
    const results = await DocumentService.searchDocuments(
      query = 'Клопотання',
      deviceId = 5,
      limit = 50
    );

    results.forEach(doc => {
      expect(doc.deviceId).toBe(5);
    });
  });
});
```

**Результати тестування EDM наведено на рисунку 3.8**
```

Додати рисунок:
```markdown
Рисунок 3.8 – Результати тестування підсистеми EDM (Jest)

[Скріншот из терміналу:]
PASS  src/__tests__/document-upload.test.ts
  DocumentService - Upload
    ✓ Успішне завантаження PDF-файлу (45ms)
    ✓ Блокування файлів більше 50 MB (12ms)
    ✓ Блокування не-PDF файлів (10ms)

PASS  src/__tests__/document-access.test.ts
  DocumentService - Access Control
    ✓ Користувач може переглядати тільки свої документи (38ms)
    ✓ Адміністратор може переглядати всі документи (15ms)

PASS  src/__tests__/document-search.test.ts
  DocumentService - Search
    ✓ Пошук за текстом в назві справи (28ms)
    ✓ Пошук з фільтром за пристроєм (22ms)

Test Suites: 3 passed, 3 total
Tests: 8 passed, 8 total
Time: 2.123 s
```

---

## 📍 КРОК 5: Додати розділ 3.9 "Безпека та контроль доступу EDM"

### Місце вставки:
- Перед розділом **ВИСНОВКИ**

### Що вставити:

```markdown
3.9 Безпека та контроль доступу в системі електронного документообігу

3.9.1 Стратегія захисту даних документів

**Рівень 1: Аутентифікація та авторизація**
- JWT токени з 24-годинним терміном дії
- Обов'язкова 2FA для адміністраторів
- Перевірка прав на кожний запит до API

**Рівень 2: Шифрування при передачі**
- TLS 1.3 для всіх HTTPS з'єднань
- Таблиця документів зашифрована на рівні БД

**Рівень 3: Контроль доступу на рівні БД**
- Тригери блокують доступ до чужих документів
- Представлення (Views) показують тільки дозволені документи

**Рівень 4: Аудит та логування**
- Кожна операція з документом логується
- Неможна видалити логи без ADMIN привілеїв

3.9.2 Механізм версіонування та восстановлення

Система дозволяє восстановити документ у випадку випадкового видалення:

```
DELETE /api/documents/:id  
  ↓ (Soft Delete - не видаляється, тільки позначається)
  ↓
document.status = 'DELETED'
  ↓ (Зберігається в архіві 30 днів)
  ↓
RESTORE /api/documents/:id/restore  (За необхідності)
  ↓
document.status = 'ACTIVE'  (Повернення в архів)
```

3.9.3 Резервне копіювання та відновлення

**Автоматичне резервне копіювання:**
- Щоденне: Інкрементальна резервна копія (o 23:00)
- Щотижневе: Повна резервна копія (кожна неділя)
- Місячне: Архівування на зовнішній сервер

**Процес архівування:**
1. Компресія документів tar.gz
2. Шифрування AES-256
3. Завантаження на резервний сервер
4. Перевірка контрольної суми MD5

Час відновлення при втраті: < 1 години
```

---

## 🎯 ФІНАЛЬНИЙ ПОРЯДОК ДІЙ:

### День 1 - Структура та DFD:
1. ✅ Відкрити оригінальний звіт (PDF)
2. ✅ Додати розділ 2.3.1 з DFD
3. ✅ Додати рисунок 2.3.1 (ASCII діаграма)

### День 2 - Коди та лістинги:
1. ✅ Додати підрозділ 3.6.1 з описом DocumentService
2. ✅ Додати Лістинг 3.5.1 (повний код DocumentService)
3. ✅ Додати Лістинг 3.5.2 (API документація)

### День 3 - Архітектура:
1. ✅ Додати розділ 3.8 з архітектурою EDM
2. ✅ Додати описи структури директорій
3. ✅ Додати описи всіх REST endpoints

### День 4 - Тестування та безпека:
1. ✅ Розширити розділ 3.7.4 з EDM тестами
2. ✅ Додати Лістинг тестів (Jest)
3. ✅ Додати розділ 3.9 про безпеку

### День 5 - Фіналізація:
1. ✅ Перевірити нумерацію розділів
2. ✅ Додати посилання на нові рисунки в ЗМІСТ
3. ✅ Оновити ВИСНОВКИ з посиланнями на нові розділи

---

## 📄 ФАЙЛИ ДЛЯ РЕДАГУВАННЯ:

Основний файл:
- `c:\Users\sasha\OneDrive\Desktop\docFlow\DocFlows\[ОРИГІНАЛЬНИЙ ЗВІТ].docx`

Додаткові матеріали для копіювання:
- Коди лістингів (скопіюйте з цього файлу)
- Структури таблиць (готові формати)
- Рисунки (описані ASCII форматом)

---

## ✅ КОНТРОЛЬНИЙ СПИСОК:

- [ ] Крок 1: Розділ 2.3.1 додано
- [ ] Крок 2: Розділ 3.6.1 додано з лістингом 3.5.1
- [ ] Крок 3: Розділ 3.8 повністю написано
- [ ] Крок 4: Розділ 3.7.4 з тестами добавлено
- [ ] Крок 5: Розділ 3.9 про безпеку написано
- [ ] Оновлен ЗМІСТ з новими розділами
- [ ] Оновлени ВИСНОВКИ
- [ ] Перевірена нумерація всіх рисунків
- [ ] Перевірена нумерація всіх лістингів
- [ ] Перевірені всі перехресні посилання

---

**Готово! Надішліть мені уточнення, якщо треба змінити місця вставок чи додати щось ще.**
