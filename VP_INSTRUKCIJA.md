# Інструкція: Створення діаграми класів в Visual Paradigm

## 📋 Структура моделі DocFlow

### КРОК 1: Створити Enumerations (Перелічення)

#### 1.1 Role
```
Значення:
- ADMIN
- MANAGER
```

#### 1.2 DeviceLifecycleStatus
```
Значення:
- IN_STOCK
- ASSIGNED
- IN_REPAIR
- RETIRED
```

#### 1.3 DeviceEventType
```
Значення:
- CREATED
- UPDATED
- STATUS_CHANGED
- TRANSFERRED
- DOCUMENT_LINKED
- ACT_CREATED
- RETIRED
```

#### 1.4 DocumentStatus
```
Значення:
- IN_WORK
- DONE_D3
- ERROR
```

---

## 📊 КРОК 2: Створити класи

### Class: User
```
Видимість: public
Атрибути:
  - id: int [PK]
  - email: String [Unique]
  - password: String
  - role: Role
  - createdAt: DateTime

Методи:
  + getLogs(): Log[]
  + getResponsibleDevices(): Device[]
  + getCreatedActs(): AssetAct[]
  + getDeviceEvents(): DeviceEvent[]
```

### Class: Device
```
Видимість: public
Атрибути:
  - id: int [PK]
  - name: String
  - inventoryNo: String [Unique]
  - type: String
  - location: String
  - status: DeviceLifecycleStatus
  - notes: String
  - acquiredAt: DateTime
  - retiredAt: DateTime [optional]
  - responsibleUserId: int [FK]
  - createdAt: DateTime
  - updatedAt: DateTime

Методи:
  + getResponsibleUser(): User
  + getDocuments(): Document[]
  + getActs(): AssetAct[]
  + getEvents(): DeviceEvent[]
```

### Class: Document
```
Видимість: public
Атрибути:
  - id: int [PK]
  - caseNumber: String
  - type: String
  - typeId: int [FK]
  - pages: int
  - title: String
  - processNumber: String [optional]
  - deviceId: int [FK, optional]
  - filePath: String
  - status: DocumentStatus
  - createdAt: DateTime
  - updatedAt: DateTime

Методи:
  + getDevice(): Device
  + getEvents(): DeviceEvent[]
```

### Class: AssetAct
```
Видимість: public
Атрибути:
  - id: int [PK]
  - deviceId: int [FK]
  - createdByUserId: int [FK]
  - title: String
  - actType: String
  - location: String
  - notes: String
  - fromResponsibleId: int
  - toResponsibleId: int
  - createdAt: DateTime

Методи:
  + getDevice(): Device
  + getCreatedBy(): User
  + getEvents(): DeviceEvent[]
```

### Class: DeviceEvent
```
Видимість: public
Атрибути:
  - id: int [PK]
  - deviceId: int [FK]
  - actorUserId: int [FK]
  - type: DeviceEventType
  - title: String
  - details: String [optional]
  - fromStatus: DeviceLifecycleStatus [optional]
  - toStatus: DeviceLifecycleStatus [optional]
  - fromResponsibleId: int [optional]
  - toResponsibleId: int [optional]
  - documentId: int [FK, optional]
  - assetActId: int [FK, optional]
  - createdAt: DateTime

Методи:
  + getDevice(): Device
  + getActor(): User
  + getDocument(): Document
  + getAssetAct(): AssetAct
```

### Class: Log
```
Видимість: public
Атрибути:
  - id: int [PK]
  - userId: int [FK]
  - action: String
  - meta: String [optional]
  - createdAt: DateTime

Методи:
  + getUser(): User
```

### Class: DocumentType
```
Видимість: public
Атрибути:
  - id: int [PK]
  - name: String [Unique]
```

---

## 🔗 КРОК 3: Створити асоціації (Association/Relationship)

### Асоціації від User:
1. **User → Device** (1:many)
   - Label: "responsible for"
   - User має 1, Device має 0..*
   
2. **User → AssetAct** (1:many)
   - Label: "creates"
   - User має 1, AssetAct має 0..*

3. **User → DeviceEvent** (1:many)
   - Label: "performs"
   - User має 1, DeviceEvent має 0..*

4. **User → Log** (1:many)
   - Label: "generates"
   - User має 1, Log має 0..*

### Асоціації від Device:
5. **Device → Document** (1:many)
   - Label: "contains"
   - Device має 1, Document має 0..*

6. **Device → AssetAct** (1:many)
   - Label: "transferred by"
   - Device має 1, AssetAct має 0..*

7. **Device → DeviceEvent** (1:many)
   - Label: "has events"
   - Device має 1, DeviceEvent має 0..*

### Асоціації від Document:
8. **Document → Device** (0..1:1)
   - Label: "references"
   - Document має 0..1, Device має 1

9. **Document → DeviceEvent** (1:many)
   - Label: "has events"
   - Document має 1, DeviceEvent має 0..*

### Асоціації від AssetAct:
10. **AssetAct → DeviceEvent** (1:many)
    - Label: "creates"
    - AssetAct має 1, DeviceEvent має 0..*

---

## 🎨 КРОК 4: Форматування

### Кольори класів:
- **User** → Помаранчевий (#FFE4CC)
- **Device** → Зелений (#E8F8F0)
- **Document** → Жовтий (#FFF9E6)
- **AssetAct** → Червоний (#FFE8E8)
- **DeviceEvent** → Синій (#E8E8FF)
- **Log** → Сірий (#F0F0F0)
- **DocumentType** → Бежевий (#FAFAFA)

### Розташування на полотні:
```
┌─────────────────────────────────────┐
│                                       │
│  User (центр-вгорі)                  │
│  ↙   ↓   ↓   ↘                       │
│ Device  AssetAct  DeviceEvent  Log   │
│   ↓        ↓          ↓              │
│ Document DocumentType               │
│                                       │
└─────────────────────────────────────┘
```

---

## ⚡ ШВИДКИЙ СТАРТ В VISUAL PARADIGM:

1. **File → New → UML Class Diagram**

2. Натисни **Enumeration** в toolbar
   - Додай 4 перелічення

3. Натисни **Class** в toolbar
   - Створи 7 класів

4. Додай атрибути (Double-click на класі → Attributes tab)

5. Додай методи (Double-click на класі → Operations tab)

6. Вибір **Association** з toolbar
   - Проведи лінії між класами

7. Налаштуй мультиплічність (Right-click на асоціації → Edit)

8. Розфарбуй класи (Right-click → Style → Background Color)

---

## 📸 Результат:

Діаграма буде показувати:
- ✅ 7 класів з усіма атрибутами
- ✅ 4 перелічення
- ✅ 10 асоціацій з мультиплічністю
- ✅ Методи доступу для кожного класу
- ✅ Кольорова розфарбовка за функціями
