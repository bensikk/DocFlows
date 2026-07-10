import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { generateToken, authMiddleware, requireRole } from './auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';

const upload = multer({ dest: 'uploads/' });
const uploadsDir = path.resolve('uploads');

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const ADMIN_ONLY = ['ADMIN'];
const DOCUMENT_ROLES = ['ADMIN', 'MANAGER'];
const DEVICE_STATUSES = ['IN_STOCK', 'ASSIGNED', 'IN_REPAIR', 'RETIRED'];
const DOCUMENT_STATUSES = ['IN_WORK', 'DONE_D3', 'ERROR'];

type AuthedRequest = Request & { user?: any };

app.use(cors());
app.use(bodyParser.json());

app.get('/health', (req, res) => res.json({ ok: true }));

function sanitizeDevicePayload(input: Record<string, any>) {
  const data: Record<string, any> = {};

  if (typeof input.name === 'string') data.name = input.name.trim();
  if (typeof input.inventoryNo === 'string') data.inventoryNo = input.inventoryNo.trim();
  if (typeof input.type === 'string') data.type = input.type.trim();
  if (typeof input.location === 'string' || input.location === null) data.location = input.location || null;
  if (typeof input.notes === 'string' || input.notes === null) data.notes = input.notes || null;

  if (typeof input.status === 'string' && DEVICE_STATUSES.includes(input.status)) {
    data.status = input.status;
  }

  if (input.responsibleUserId !== undefined) {
    data.responsibleUserId = input.responsibleUserId ? Number(input.responsibleUserId) : null;
  }

  if (input.acquiredAt) data.acquiredAt = new Date(input.acquiredAt);
  if (input.retiredAt) data.retiredAt = new Date(input.retiredAt);

  return data;
}

function buildDeviceFilters(query: Record<string, any>) {
  const where: Record<string, any> = {};
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const status = typeof query.status === 'string' ? query.status.trim() : '';
  const location = typeof query.location === 'string' ? query.location.trim() : '';
  const type = typeof query.type === 'string' ? query.type.trim() : '';
  const responsibleUserId = typeof query.responsibleUserId === 'string' ? query.responsibleUserId.trim() : '';

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { inventoryNo: { contains: search, mode: 'insensitive' } },
      { type: { contains: search, mode: 'insensitive' } },
      { location: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (status && DEVICE_STATUSES.includes(status)) where.status = status;
  if (location) where.location = { contains: location, mode: 'insensitive' };
  if (type) where.type = { contains: type, mode: 'insensitive' };
  if (responsibleUserId) where.responsibleUserId = Number(responsibleUserId);

  return where;
}

async function createDeviceEvent(tx: any, payload: Record<string, any>) {
  return tx.deviceEvent.create({ data: payload });
}

function buildTransferDocumentTitle(device: any, nextResponsible: any) {
  return `Акт прийому-передачі ${device.name} (${device.inventoryNo}) -> ${nextResponsible.email}`;
}

function buildRepairActTitle(device: any) {
  const inv = device.inventoryNo ? `(${device.inventoryNo})` : '';
  return `Акт відправки в ремонт ${device.name} ${inv}`;
}

function buildAssetActFilters(query: Record<string, any>) {
  const where: Record<string, any> = {};
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const deviceId = typeof query.deviceId === 'string' ? query.deviceId.trim() : '';

  if (deviceId) where.deviceId = Number(deviceId);
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { notes: { contains: search, mode: 'insensitive' } },
      { device: { name: { contains: search, mode: 'insensitive' } } },
      { device: { inventoryNo: { contains: search, mode: 'insensitive' } } },
    ];
  }

  return where;
}

// Auth
app.post('/auth/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  const token = generateToken({ userId: user.id, role: user.role });
  res.json({ token });
});

// Public registration disabled. Admins should create users via admin UI/API.
app.post('/auth/register', async (req: Request, res: Response) => {
  res.status(404).json({ error: 'Registration is disabled' })
})

// Admin can create users with specified role
app.post('/users', authMiddleware, requireRole(['ADMIN']), async (req: AuthedRequest, res: Response) => {
  const { email, password, role } = req.body
  if (!email || !password || !role) return res.status(400).json({ error: 'email, password and role are required' })
  const exists = await prisma.user.findUnique({ where: { email } })
  if (exists) return res.status(400).json({ error: 'User exists' })
  const hashed = await bcrypt.hash(password, 10)
  const user = await prisma.user.create({ data: { email, password: hashed, role } as any })
  await prisma.log.create({ data: { userId: req.user.userId, action: 'admin_create_user', meta: JSON.stringify({ id: user.id, email: user.email, role: user.role }) } })
  res.json({ id: user.id, email: user.email, role: user.role })
})

// Delete user (admin only). Nullify relations before delete to avoid FK errors.
app.delete('/users/:id', authMiddleware, requireRole(['ADMIN']), async (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id)
  const user = await prisma.user.findUnique({ where: { id } })
  if (!user) return res.status(404).json({ error: 'User not found' })
  if (req.user.userId === id) return res.status(400).json({ error: 'Cannot delete self' })

  await prisma.$transaction(async (tx) => {
    await tx.log.create({ data: { userId: req.user.userId, action: 'admin_delete_user', meta: JSON.stringify({ deletedUserId: id, deletedEmail: user.email }) } })
    await tx.device.updateMany({ where: { responsibleUserId: id }, data: { responsibleUserId: null } })
    await tx.assetAct.updateMany({ where: { createdByUserId: id }, data: { createdByUserId: null } })
    await tx.deviceEvent.updateMany({ where: { actorUserId: id }, data: { actorUserId: null } })
    await tx.log.deleteMany({ where: { userId: id } })
    await tx.user.delete({ where: { id } })
  })

  res.json({ ok: true })
})

// me: get current user info
app.get('/auth/me', authMiddleware, async (req: AuthedRequest, res: Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  const { password, ...rest } = user as any;
  res.json(rest);
});

app.get('/users', authMiddleware, requireRole(ADMIN_ONLY), async (req: AuthedRequest, res: Response) => {
  const users = await prisma.user.findMany({
    orderBy: { email: 'asc' },
    select: { id: true, email: true, role: true, createdAt: true },
  });
  res.json(users);
});

// Devices CRUD
app.post('/devices', authMiddleware, requireRole(ADMIN_ONLY), async (req: AuthedRequest, res: Response) => {
  const data = sanitizeDevicePayload(req.body || {});
  if (!data.name || !data.inventoryNo || !data.type) {
    return res.status(400).json({ error: 'name, inventoryNo and type are required' });
  }
  if (!data.status) data.status = data.responsibleUserId ? 'ASSIGNED' : 'IN_STOCK';

  const device = await prisma.$transaction(async (tx) => {
    const created = await tx.device.create({ data: data as any });
    await createDeviceEvent(tx, {
      deviceId: created.id,
      actorUserId: req.user.userId,
      type: 'CREATED',
      title: `Створено пристрій ${created.name}`,
      details: JSON.stringify({ inventoryNo: created.inventoryNo, status: created.status }),
      toStatus: created.status,
      toResponsibleId: created.responsibleUserId,
    });
    await tx.log.create({ data: { userId: req.user.userId, action: 'create_device', meta: JSON.stringify(created) } });
    return created;
  });

  res.json(device);
});

app.get('/devices', authMiddleware, async (req: AuthedRequest, res: Response) => {
  const where = buildDeviceFilters(req.query as Record<string, any>);
  const devices = await prisma.device.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    include: {
      responsibleUser: { select: { id: true, email: true, role: true } },
      _count: { select: { documents: true, acts: true, events: true } },
    },
  });
  res.json(devices);
});

app.get('/devices/:id/history', authMiddleware, async (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const device = await prisma.device.findUnique({
    where: { id },
    include: {
      responsibleUser: { select: { id: true, email: true, role: true } },
      documents: { orderBy: { createdAt: 'desc' } },
      acts: { orderBy: { createdAt: 'desc' }, include: { createdBy: { select: { id: true, email: true, role: true } } } },
      events: {
        orderBy: { createdAt: 'desc' },
        include: {
          actor: { select: { id: true, email: true, role: true } },
          document: { select: { id: true, title: true, type: true } },
          assetAct: { select: { id: true, title: true, actType: true } },
        },
      },
    },
  });
  if (!device) return res.status(404).json({ error: 'Device not found' });
  res.json(device);
});

// Update device
app.put('/devices/:id', authMiddleware, requireRole(ADMIN_ONLY), async (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const previous = await prisma.device.findUnique({ where: { id } });
  if (!previous) return res.status(404).json({ error: 'Device not found' });

  const data = sanitizeDevicePayload(req.body || {});
  if (data.status === 'RETIRED' && !data.retiredAt) data.retiredAt = new Date();
  if (data.status && data.status !== 'RETIRED') data.retiredAt = null;
  if (data.responsibleUserId && !data.status) data.status = 'ASSIGNED';

  const device = await prisma.$transaction(async (tx) => {
    const updated = await tx.device.update({ where: { id }, data });
    await createDeviceEvent(tx, {
      deviceId: id,
      actorUserId: req.user.userId,
      type: updated.status === 'RETIRED' ? 'RETIRED' : previous.status !== updated.status ? 'STATUS_CHANGED' : 'UPDATED',
      title: updated.status === 'RETIRED' ? `Пристрій ${updated.name} списано` : `Оновлено пристрій ${updated.name}`,
      details: JSON.stringify(data),
      fromStatus: previous.status,
      toStatus: updated.status,
      fromResponsibleId: previous.responsibleUserId,
      toResponsibleId: updated.responsibleUserId,
    });
    // If device was moved to IN_REPAIR, create an AssetAct (repair act) and a related event
    if (previous.status !== 'IN_REPAIR' && updated.status === 'IN_REPAIR') {
      const assetAct = await tx.assetAct.create({
        data: {
          deviceId: updated.id,
          createdByUserId: req.user.userId,
          title: buildRepairActTitle(updated),
          actType: 'REPAIR',
          location: updated.location || null,
          notes: data.notes || null,
          fromResponsibleId: previous.responsibleUserId || null,
          toResponsibleId: null,
        },
      });

      await createDeviceEvent(tx, {
        deviceId: updated.id,
        actorUserId: req.user.userId,
        type: 'ACT_CREATED',
        title: `Створено акт ремонту для пристрою ${updated.name}`,
        details: assetAct.title,
        assetActId: assetAct.id,
        fromResponsibleId: previous.responsibleUserId || null,
        toResponsibleId: null,
      });
    }
    await tx.log.create({ data: { userId: req.user.userId, action: 'update_device', meta: JSON.stringify({ id, data }) } });
    return updated;
  });

  res.json(device);
});

app.post('/devices/:id/transfer', authMiddleware, requireRole(ADMIN_ONLY), async (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const responsibleUserId = Number(req.body.responsibleUserId);
  const location = typeof req.body.location === 'string' ? req.body.location.trim() : undefined;
  const notes = typeof req.body.notes === 'string' ? req.body.notes.trim() : null;

  if (!responsibleUserId) return res.status(400).json({ error: 'responsibleUserId is required' });

  const [device, nextResponsible] = await Promise.all([
    prisma.device.findUnique({ where: { id }, include: { responsibleUser: true } }),
    prisma.user.findUnique({ where: { id: responsibleUserId } }),
  ]);

  if (!device) return res.status(404).json({ error: 'Device not found' });
  if (!nextResponsible) return res.status(404).json({ error: 'Responsible user not found' });

  const result = await prisma.$transaction(async (tx) => {
    const updatedDevice = await tx.device.update({
      where: { id },
      data: {
        responsibleUserId,
        location: location !== undefined ? location : device.location,
        status: 'ASSIGNED',
      },
      include: { responsibleUser: { select: { id: true, email: true, role: true } } },
    });

    const assetAct = await tx.assetAct.create({
      data: {
        deviceId: device.id,
        createdByUserId: req.user.userId,
        title: buildTransferDocumentTitle(device, nextResponsible),
        actType: 'TRANSFER',
        location: location !== undefined ? location : device.location,
        notes,
        fromResponsibleId: device.responsibleUserId,
        toResponsibleId: responsibleUserId,
      },
    });

    await createDeviceEvent(tx, {
      deviceId: device.id,
      actorUserId: req.user.userId,
      type: 'TRANSFERRED',
      title: `Передача пристрою ${device.name}`,
      details: notes,
      fromStatus: device.status,
      toStatus: 'ASSIGNED',
      fromResponsibleId: device.responsibleUserId,
      toResponsibleId: responsibleUserId,
      assetActId: assetAct.id,
    });

    await createDeviceEvent(tx, {
      deviceId: device.id,
      actorUserId: req.user.userId,
      type: 'ACT_CREATED',
      title: `Створено акт для пристрою ${device.name}`,
      details: assetAct.title,
      assetActId: assetAct.id,
      fromResponsibleId: device.responsibleUserId,
      toResponsibleId: responsibleUserId,
    });

    await tx.log.create({
      data: {
        userId: req.user.userId,
        action: 'transfer_device',
        meta: JSON.stringify({ id, responsibleUserId, assetActId: assetAct.id, notes, location }),
      },
    });

    return { device: updatedDevice, assetAct };
  });

  res.json(result);
});

// Delete device
app.delete('/devices/:id', authMiddleware, requireRole(ADMIN_ONLY), async (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  await prisma.device.delete({ where: { id } });
  await prisma.log.create({ data: { userId: req.user.userId, action: 'delete_device', meta: JSON.stringify({ id }) } });
  res.json({ ok: true });
});

// Documents CRUD
app.post('/documents', authMiddleware, requireRole(DOCUMENT_ROLES), async (req: AuthedRequest, res: Response) => {
  const { caseNumber, type, pages, processNumber, deviceId } = req.body;
  const status = typeof req.body.status === 'string' && DOCUMENT_STATUSES.includes(req.body.status) ? req.body.status : undefined;
  const title = `${caseNumber} ${type} ${pages}стр`;
  const doc = await prisma.$transaction(async (tx) => {
    const created = await tx.document.create({
      data: {
        caseNumber,
        type,
        pages: Number(pages),
        title,
        processNumber,
        deviceId: deviceId ? Number(deviceId) : null,
        ...(status ? { status } : {}),
      },
    });

    if (created.deviceId) {
      await createDeviceEvent(tx, {
        deviceId: created.deviceId,
        actorUserId: req.user.userId,
        type: 'DOCUMENT_LINKED',
        title: `До пристрою прив'язано документ ${created.title}`,
        documentId: created.id,
      });
    }

    await tx.log.create({ data: { userId: req.user.userId, action: 'create_document', meta: JSON.stringify(created) } });
    return created;
  });

  res.json(doc);
});

// Upload scanned document file
app.post('/documents/:id/upload', authMiddleware, requireRole(DOCUMENT_ROLES), upload.single('file'), async (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const targetDir = typeof req.body.targetDir === 'string' && req.body.targetDir.trim() ? path.resolve(req.body.targetDir.trim()) : uploadsDir;
  const originalExt = path.extname(req.file.originalname || '');
  const storedName = `${id}-${Date.now()}${originalExt}`;
  const targetPath = path.join(targetDir, storedName);
  await fs.mkdir(targetDir, { recursive: true });
  await fs.copyFile(req.file.path, targetPath);
  await fs.unlink(req.file.path).catch(() => undefined);
  await prisma.document.update({ where: { id }, data: { filePath: targetPath } });
  await prisma.log.create({ data: { userId: req.user.userId, action: 'upload_document', meta: JSON.stringify({ id, path: targetPath }) } });
  res.json({ ok: true, path: targetPath });
});

app.get('/documents/:id/file', authMiddleware, async (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc?.filePath) return res.status(404).json({ error: 'File not found' });
  const absolutePath = path.isAbsolute(doc.filePath) ? doc.filePath : path.resolve(doc.filePath);
  return res.sendFile(absolutePath, (err) => {
    if (err) res.status(404).json({ error: 'File not found' });
  });
});

app.delete('/documents/:id', authMiddleware, requireRole(DOCUMENT_ROLES), async (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return res.status(404).json({ error: 'Document not found' });

  const filePath = doc.filePath ? (path.isAbsolute(doc.filePath) ? doc.filePath : path.resolve(doc.filePath)) : null;
  let fileDeleted = false;

  if (filePath) {
    try {
      await fs.unlink(filePath);
      fileDeleted = true;
    } catch (error: any) {
      if (error?.code !== 'ENOENT') {
        console.error('Failed to delete document file', filePath, error);
      }
    }
  }

  await prisma.document.delete({ where: { id } });
  await prisma.log.create({
    data: {
      userId: req.user.userId,
      action: 'delete_document',
      meta: JSON.stringify({ id, filePath, fileDeleted }),
    },
  });

  res.json({ ok: true, fileDeleted });
});

app.get('/documents', authMiddleware, async (req: AuthedRequest, res: Response) => {
  const where: Record<string, any> = {};
  if (typeof req.query.status === 'string' && req.query.status !== 'all') where.status = req.query.status;
  if (typeof req.query.deviceId === 'string' && req.query.deviceId) where.deviceId = Number(req.query.deviceId);
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const search = req.query.search.trim();
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { caseNumber: { contains: search, mode: 'insensitive' } },
      { type: { contains: search, mode: 'insensitive' } },
    ];
  }

  const docs = await prisma.document.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      device: { select: { id: true, name: true, inventoryNo: true } },
    },
  });
  res.json(docs);
});

app.get('/asset-acts', authMiddleware, requireRole(ADMIN_ONLY), async (req: AuthedRequest, res: Response) => {
  const where = buildAssetActFilters(req.query as Record<string, any>);
  const acts = await prisma.assetAct.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      device: { select: { id: true, name: true, inventoryNo: true, type: true } },
      createdBy: { select: { id: true, email: true, role: true } },
    },
  });
  // For each act, try to find the first device event after act.createdAt that set device to ASSIGNED (returned to work)
  const actsWithReturn = await Promise.all(acts.map(async (act) => {
    const returnedEvent = await prisma.deviceEvent.findFirst({
      where: {
        deviceId: act.deviceId,
        toStatus: 'ASSIGNED',
        createdAt: { gte: act.createdAt },
      },
      orderBy: { createdAt: 'asc' },
    });
    return { ...act, returnedAt: returnedEvent ? returnedEvent.createdAt : null } as any;
  }));

  res.json(actsWithReturn);
});

// Delete an asset act
app.delete('/asset-acts/:id', authMiddleware, requireRole(ADMIN_ONLY), async (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const act = await prisma.assetAct.findUnique({ where: { id } });
  if (!act) return res.status(404).json({ error: 'Act not found' });

  // remove any device events that reference this act
  await prisma.deviceEvent.deleteMany({ where: { assetActId: id } });
  await prisma.assetAct.delete({ where: { id } });
  await prisma.log.create({ data: { userId: req.user.userId, action: 'delete_asset_act', meta: JSON.stringify({ id }) } });
  res.json({ ok: true });
});

app.put('/documents/:id/status', authMiddleware, async (req: AuthedRequest, res: Response) => {
  const id = Number(req.params.id);
  const { status } = req.body;
  const doc = await prisma.document.update({ where: { id }, data: { status } });
  await prisma.log.create({ data: { userId: req.user.userId, action: 'update_document_status', meta: JSON.stringify({ id, status }) } });
  res.json(doc);
});

app.get('/reports/inventory', authMiddleware, requireRole(ADMIN_ONLY), async (req: AuthedRequest, res: Response) => {
  const where = buildDeviceFilters(req.query as Record<string, any>);
  const devices = await prisma.device.findMany({
    where,
    orderBy: { updatedAt: 'desc' },
    include: {
      responsibleUser: { select: { id: true, email: true, role: true } },
      documents: { select: { id: true, type: true } },
      acts: { select: { id: true, actType: true } },
      _count: { select: { events: true } },
    },
  });

  const summary = {
    totalDevices: devices.length,
    assignedDevices: devices.filter((device) => device.status === 'ASSIGNED').length,
    inRepairDevices: devices.filter((device) => device.status === 'IN_REPAIR').length,
    retiredDevices: devices.filter((device) => device.status === 'RETIRED').length,
    generatedActs: devices.reduce((sum, device) => sum + device.acts.length, 0),
  };

  const byType = Object.entries(
    devices.reduce((acc: Record<string, number>, device) => {
      acc[device.type] = (acc[device.type] || 0) + 1;
      return acc;
    }, {})
  ).map(([label, value]) => ({ label, value }));

  const byStatus = Object.entries(
    devices.reduce((acc: Record<string, number>, device) => {
      acc[device.status] = (acc[device.status] || 0) + 1;
      return acc;
    }, {})
  ).map(([label, value]) => ({ label, value }));

  res.json({ summary, byType, byStatus, devices });
});

// Change password
app.post('/auth/change-password', authMiddleware, async (req: AuthedRequest, res: Response) => {
  const { oldPassword, newPassword } = req.body;
  const user = await prisma.user.findUnique({ where: { id: req.user.userId } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  const ok = await bcrypt.compare(oldPassword, user.password);
  if (!ok) return res.status(400).json({ error: 'Old password incorrect' });
  const hashed = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({ where: { id: user.id }, data: { password: hashed } });
  res.json({ ok: true });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server started on ${port}`);
});
