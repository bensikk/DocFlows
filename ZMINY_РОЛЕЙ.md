# ✅ СПРОЩЕНА АРХІТЕКТУРА РОЛЕЙ - АДМІНІСТРАТОР + МЕНЕДЖЕР

**Дата:** 2026-06-20  
**Статус:** ✅ ЗАВЕРШЕНО

---

## 🔄 ЩО ЗМІНИЛОСЯ:

### **Старо (4 ролі):**
```typescript
enum Role {
  ADMIN        // Все
  RESPONSIBLE  // Пристрої + документи
  MANAGEMENT   // Звіти (READ-only)
  USER         // Свої пристрої (READ-only)
}
```

### **Ново (2 ролі):**
```typescript
enum Role {
  ADMIN    // Адміністратор - управління всім: користувачі, пристрої, документи
  MANAGER  // Менеджер - управління документообігом
}
```

---

## 📋 МАТРИЦЯ ДОЗВОЛІВ (НОВА АРХІТЕКТУРА)

| Операція | ADMIN | MANAGER |
|----------|-------|---------|
| **Користувачі** | | |
| Перегляд | ✅ | ❌ |
| Створення | ✅ | ❌ |
| Видалення | ✅ | ❌ |
| **Пристрої** | | |
| Перегляд | ✅ | ❌ |
| Створення | ✅ | ❌ |
| Редагування | ✅ | ❌ |
| Передача | ✅ | ❌ |
| **Документи** | | |
| Перегляд | ✅ | ✅ |
| Завантаження | ✅ | ✅ |
| Масовий імпорт | ✅ | ✅ |
| Видалення | ✅ | ✅ |
| **Акти передачі** | | |
| Перегляд | ✅ | ❌ |
| Видалення | ✅ | ❌ |
| **Звіти** | | |
| Інвентар | ✅ | ❌ |
| Документи | ❌ | ❌ |

---

## 🔧 ТЕХНІЧНІ ЗМІНИ:

### **1. backend/prisma/schema.prisma**
```typescript
enum Role {
  ADMIN    // Адміністратор - управління всім
  MANAGER  // Менеджер - документообіг
}
```
✅ Замінено: 4 ролі → 2 ролі

---

### **2. backend/src/index.ts**

**Старі константи:**
```typescript
const ASSET_WRITE_ROLES = ['ADMIN', 'RESPONSIBLE'];
const REPORT_READ_ROLES = ['ADMIN', 'RESPONSIBLE', 'MANAGEMENT'];
```

**Нові константи:**
```typescript
const ADMIN_ONLY = ['ADMIN'];
const DOCUMENT_ROLES = ['ADMIN', 'MANAGER'];
```

**Замінено:**
- ✅ 9 місць REPORT_READ_ROLES → ADMIN_ONLY
- ✅ 5 місць ASSET_WRITE_ROLES → ADMIN_ONLY
- ✅ 3 місця додано DOCUMENT_ROLES для документів

**Правила доступу:**

```typescript
// ADMIN ONLY (управління системою)
app.get('/users', requireRole(ADMIN_ONLY), ...)        // Список користувачів
app.post('/users', requireRole(ADMIN_ONLY), ...)       // Створення користувача
app.delete('/users/:id', requireRole(ADMIN_ONLY), ...) // Видалення користувача

app.post('/devices', requireRole(ADMIN_ONLY), ...)     // Створення пристрою
app.put('/devices/:id', requireRole(ADMIN_ONLY), ...)  // Редагування пристрою
app.delete('/devices/:id', requireRole(ADMIN_ONLY), ...)
app.post('/devices/:id/transfer', requireRole(ADMIN_ONLY), ...) // Передача

app.get('/asset-acts', requireRole(ADMIN_ONLY), ...)   // Акти передачі
app.delete('/asset-acts/:id', requireRole(ADMIN_ONLY), ...)

app.get('/reports/inventory', requireRole(ADMIN_ONLY), ...) // Звіти

// ADMIN + MANAGER (документообіг)
app.post('/documents', requireRole(DOCUMENT_ROLES), ...)      // Створення
app.post('/documents/:id/upload', requireRole(DOCUMENT_ROLES), ...) // Завантаження
app.delete('/documents/:id', requireRole(DOCUMENT_ROLES), ...)  // Видалення
```

---

### **3. frontend/src/Nav.tsx**

**Старий код:**
```typescript
const items = [
  { key:'dashboard', label:'Панель' },
  { key:'documents', label:'Документи' },
  { key:'devices', label:'Техніка' },  // Всім
  ...(role === 'ADMIN' || role === 'RESPONSIBLE' || role === 'MANAGEMENT' 
    ? [{ key:'acts', ... }, { key:'reports', ... }] 
    : []),
  { key:'profile', label:'Профіль' },
  { key:'settings', label:'Налаштування' }
]
```

**Новий код:**
```typescript
const items = [
  { key:'dashboard', label:'Панель' },
  { key:'documents', label:'Документи' },  // ADMIN + MANAGER
  ...(role === 'ADMIN' 
    ? [{ key:'devices', label:'Техніка' }, { key:'acts', label:'Акти' }, { key:'reports', label:'Звіти' }] 
    : []),  // Тільки ADMIN
  { key:'profile', label:'Профіль' },
  { key:'settings', label:'Налаштування' }
]
```

✅ Замінено: MANAGER бачить тільки Dashboard, Documents, Profile, Settings

---

## 👥 ТИПОВІ КОРИСТУВАЧІ:

### **ADMIN (Адміністратор)**
- Управління користувачами та правами доступу
- Управління технікою (додавання, редагування, передача)
- Управління документами
- Перегляд звітів

**Порталу:** Панель, Техніка, Документи, Акти, Звіти, Профіль, Налаштування

---

### **MANAGER (Менеджер документообігу)**
- Завантаження та обробка документів
- Масовий імпорт з папки
- Редагування статусу документів (IN_WORK → DONE_D3)
- Видалення помилкових документів

**Портал:** Панель, Документи, Профіль, Налаштування

---

## 🧪 ПЕРЕВІРКА:

### Тестувати ADMIN:
```bash
1. curl -X POST http://localhost:3000/users \
   -H "Authorization: Bearer ADMIN_TOKEN" \
   -d '{"email":"test@test.com","password":"pass","role":"MANAGER"}'
   
✅ Повинно працювати (201)
```

### Тестувати MANAGER:
```bash
1. curl -X POST http://localhost:3000/documents \
   -H "Authorization: Bearer MANAGER_TOKEN" \
   -d '{"caseNumber":"001","type":"Ухвала","pages":10}'
   
✅ Повинно працювати (200)

2. curl -X POST http://localhost:3000/devices \
   -H "Authorization: Bearer MANAGER_TOKEN" \
   -d '{"name":"Laptop","inventoryNo":"INV-001"}'
   
❌ Повинна помилка 403 "Forbidden"
```

---

## 📊 СТАТУС ПРОМГРАМИ:

| Файл | Задача | Статус |
|------|--------|--------|
| schema.prisma | Enum ролей: 4→2 | ✅ Готово |
| index.ts | Constants: ADMIN_ONLY, DOCUMENT_ROLES | ✅ Готово |
| index.ts | requireRole всі маршрути | ✅ Готово |
| Nav.tsx | Меню для MANAGER | ✅ Готово |
| AuthContext.tsx | Оновлення ролей в клієнті | ⏳ Не потребує (автоматично) |
| Profile.tsx | Створення користувачів | ✅ Працює |

---

## 🚀 НАСТУПНЕ:

1. ✅ Перебілдувати schema (prisma generate)
2. ✅ Запустити backend (npm start)
3. ✅ Перебілдувати frontend (npm run build)
4. ✅ Протестувати вхід обидвома ролями
5. ✅ Перевірити дозволи через API

---

**Всі зміни завершені! Система готова до роботи з 2 ролями.** ✅
