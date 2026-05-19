type PrismaLike = {
  $executeRawUnsafe: (query: string, ...params: unknown[]) => Promise<unknown>;
  $queryRawUnsafe: (query: string, ...params: unknown[]) => Promise<Array<Record<string, unknown>>>;
  $transaction: <T>(callback: (tx: any) => Promise<T>) => Promise<T>;
};

export async function assignDeviceWithTriggerCheck(
  prisma: PrismaLike,
  userId: number,
  deviceId: number
) {
  // Імітація вставки в таблицю призначень; у MySQL тригер trg_prevent_invalid_assignment
  // має згенерувати помилку, якщо статус пристрою IN_REPAIR або RETIRED.
  return prisma.$executeRawUnsafe(
    'INSERT INTO device_assignment (user_id, device_id) VALUES (?, ?)',
    userId,
    deviceId
  );
}

export async function transferDeviceWithAct(
  prisma: PrismaLike,
  payload: { deviceId: number; toUserId: number; actorUserId: number; location?: string }
) {
  // Імітація транзакційної процедури sp_transfer_device_with_act.
  return prisma.$transaction(async (tx) => {
    const updatedDevice = await tx.device.update({
      where: { id: payload.deviceId },
      data: {
        responsibleUserId: payload.toUserId,
        status: 'ASSIGNED',
        ...(payload.location ? { location: payload.location } : {}),
      },
    });

    const createdAct = await tx.assetAct.create({
      data: {
        deviceId: payload.deviceId,
        createdByUserId: payload.actorUserId,
        actType: 'TRANSFER',
        title: `Transfer device #${payload.deviceId}`,
        toResponsibleId: payload.toUserId,
        location: payload.location ?? null,
      },
    });

    return { device: updatedDevice, act: createdAct };
  });
}

export async function getUserDeviceCount(prisma: PrismaLike, userId: number): Promise<number> {
  // Імітація виклику fn_get_user_device_count(user_id).
  const result = await prisma.$queryRawUnsafe(
    'SELECT fn_get_user_device_count(?) AS deviceCount',
    userId
  );

  const count = result?.[0]?.deviceCount;
  return typeof count === 'number' ? count : Number(count ?? 0);
}
