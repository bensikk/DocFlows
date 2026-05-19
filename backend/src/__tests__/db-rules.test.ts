import {
  assignDeviceWithTriggerCheck,
  transferDeviceWithAct,
  getUserDeviceCount,
} from '../db-rules';

describe('DB business rules tests', () => {
  test('trg_prevent_invalid_assignment: throws error for IN_REPAIR/RETIRED device', async () => {
    const prismaMock = {
      $executeRawUnsafe: jest
        .fn()
        .mockRejectedValue(new Error('trg_prevent_invalid_assignment: Device is not assignable')),
      $queryRawUnsafe: jest.fn(),
      $transaction: jest.fn(),
    };

    await expect(assignDeviceWithTriggerCheck(prismaMock as any, 10, 55)).rejects.toThrow(
      /trg_prevent_invalid_assignment/i
    );
  });

  test('sp_transfer_device_with_act: updates device and creates transfer act', async () => {
    const tx = {
      device: {
        update: jest.fn().mockResolvedValue({ id: 55, status: 'ASSIGNED', responsibleUserId: 99 }),
      },
      assetAct: {
        create: jest.fn().mockResolvedValue({ id: 1001, deviceId: 55, actType: 'TRANSFER' }),
      },
    };

    const prismaMock = {
      $executeRawUnsafe: jest.fn(),
      $queryRawUnsafe: jest.fn(),
      $transaction: jest.fn(async (callback) => callback(tx)),
    };

    const result = await transferDeviceWithAct(prismaMock as any, {
      deviceId: 55,
      toUserId: 99,
      actorUserId: 1,
      location: 'Room 101',
    });

    expect(tx.device.update).toHaveBeenCalled();
    expect(tx.assetAct.create).toHaveBeenCalled();
    expect(result.device.status).toBe('ASSIGNED');
    expect(result.act.actType).toBe('TRANSFER');
  });

  test('fn_get_user_device_count: returns amount of devices assigned to user', async () => {
    const prismaMock = {
      $executeRawUnsafe: jest.fn(),
      $queryRawUnsafe: jest.fn().mockResolvedValue([{ deviceCount: 3 }]),
      $transaction: jest.fn(),
    };

    const count = await getUserDeviceCount(prismaMock as any, 99);

    expect(prismaMock.$queryRawUnsafe).toHaveBeenCalledWith(
      'SELECT fn_get_user_device_count(?) AS deviceCount',
      99
    );
    expect(count).toBe(3);
  });
});
