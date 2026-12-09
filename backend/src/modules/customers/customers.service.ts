/**
 * Storefront customer accounts. Every query is scoped to one store: an email
 * can have separate accounts in different stores, and a customer never sees
 * anything from another store.
 */
import {
  MAX_CUSTOMER_ADDRESSES,
  type CustomerAddress,
  type CustomerAddressInput,
  type CustomerLoginInput,
  type CustomerOrderSummary,
  type CustomerPasswordInput,
  type CustomerProfileInput,
  type CustomerRegisterInput,
  type Paginated,
  type StorefrontCustomer,
} from '@multistore/shared';
import { Prisma } from '../../generated/prisma/client.js';
import { signCustomerSession } from '../../lib/jwt.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { prisma } from '../../lib/prisma.js';
import { HttpError } from '../../utils/http-error.js';
import { paginated, toSkipTake } from '../../utils/pagination.js';

const customerSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  createdAt: true,
} satisfies Prisma.CustomerSelect;

type CustomerRow = Prisma.CustomerGetPayload<{ select: typeof customerSelect }>;

function toCustomer(row: CustomerRow): StorefrontCustomer {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

// Compared against when the email is unknown, so response time does not reveal which emails exist.
const dummyHash = hashPassword('timing-equalizer-not-a-real-password');

export interface CustomerAuthResult {
  customer: StorefrontCustomer;
  token: string;
}

const emailTaken = () =>
  new HttpError(409, 'An account with this email already exists', 'EMAIL_TAKEN', {
    email: ['An account with this email already exists'],
  });

export async function register(
  storeId: string,
  input: CustomerRegisterInput,
): Promise<CustomerAuthResult> {
  const existing = await prisma.customer.findUnique({
    where: { storeId_email: { storeId, email: input.email } },
    select: { id: true },
  });
  if (existing) throw emailTaken();

  try {
    const row = await prisma.customer.create({
      data: {
        storeId,
        name: input.name,
        email: input.email,
        phone: input.phone || null,
        passwordHash: await hashPassword(input.password),
      },
      select: customerSelect,
    });
    return {
      customer: toCustomer(row),
      token: signCustomerSession({ customerId: row.id, storeId }),
    };
  } catch (error) {
    // Two sign-ups with the same email at the same moment.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw emailTaken();
    }
    throw error;
  }
}

export async function login(
  storeId: string,
  input: CustomerLoginInput,
): Promise<CustomerAuthResult> {
  const row = await prisma.customer.findUnique({
    where: { storeId_email: { storeId, email: input.email } },
    select: { ...customerSelect, passwordHash: true },
  });
  const valid = await verifyPassword(input.password, row?.passwordHash ?? (await dummyHash));
  if (!row || !valid) {
    throw new HttpError(401, 'Incorrect email or password', 'INVALID_CREDENTIALS');
  }
  const { passwordHash: _hash, ...customer } = row;
  return {
    customer: toCustomer(customer),
    token: signCustomerSession({ customerId: row.id, storeId }),
  };
}

export async function getCustomer(customerId: string): Promise<StorefrontCustomer> {
  const row = await prisma.customer.findUnique({
    where: { id: customerId },
    select: customerSelect,
  });
  if (!row) throw HttpError.unauthorized();
  return toCustomer(row);
}

export async function updateProfile(
  customerId: string,
  input: CustomerProfileInput,
): Promise<StorefrontCustomer> {
  const row = await prisma.customer.update({
    where: { id: customerId },
    data: { name: input.name, phone: input.phone || null },
    select: customerSelect,
  });
  return toCustomer(row);
}

export async function changePassword(
  customerId: string,
  input: CustomerPasswordInput,
): Promise<void> {
  const row = await prisma.customer.findUnique({
    where: { id: customerId },
    select: { passwordHash: true },
  });
  if (!row) throw HttpError.unauthorized();
  if (!(await verifyPassword(input.currentPassword, row.passwordHash))) {
    throw new HttpError(400, 'The current password is incorrect', 'WRONG_PASSWORD', {
      currentPassword: ['The current password is incorrect'],
    });
  }
  await prisma.customer.update({
    where: { id: customerId },
    data: { passwordHash: await hashPassword(input.newPassword) },
  });
}

/* Orders */

export async function listOrders(
  storeId: string,
  customerId: string,
  page: number,
  pageSize: number,
): Promise<Paginated<CustomerOrderSummary>> {
  const where = { storeId, customerId } satisfies Prisma.OrderWhereInput;
  const [rows, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      select: {
        orderNumber: true,
        accessToken: true,
        status: true,
        createdAt: true,
        currency: true,
        total: true,
        items: { select: { quantity: true } },
      },
      ...toSkipTake(page, pageSize),
    }),
    prisma.order.count({ where }),
  ]);
  return paginated(
    rows.map((o) => ({
      orderNumber: o.orderNumber,
      token: o.accessToken,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
      currency: o.currency,
      total: Number(o.total.toString()),
      itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
    })),
    page,
    pageSize,
    total,
  );
}

/* Addresses */

const addressSelect = {
  id: true,
  fullName: true,
  phone: true,
  line1: true,
  line2: true,
  city: true,
  region: true,
  postalCode: true,
  country: true,
  wilaya: true,
  isDefault: true,
} satisfies Prisma.CustomerAddressSelect;

/** Database columns for an address; fields a wilaya address does not have are left empty. */
function addressData(input: CustomerAddressInput) {
  const { isDefault: _isDefault, ...fields } = input;
  return {
    line1: '',
    line2: '',
    city: '',
    region: '',
    postalCode: '',
    country: '',
    wilaya: null,
    ...fields,
  };
}

export function listAddresses(customerId: string): Promise<CustomerAddress[]> {
  return prisma.customerAddress.findMany({
    where: { customerId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    select: addressSelect,
  });
}

/**
 * Saves a new address. The first one becomes the default. Also used at
 * checkout, inside the order transaction, when the customer asks to save it.
 */
export async function createAddress(
  customerId: string,
  input: CustomerAddressInput,
  db: Prisma.TransactionClient = prisma,
): Promise<CustomerAddress> {
  const count = await db.customerAddress.count({ where: { customerId } });
  if (count >= MAX_CUSTOMER_ADDRESSES) {
    throw new HttpError(
      409,
      `You can save up to ${MAX_CUSTOMER_ADDRESSES} addresses`,
      'ADDRESS_LIMIT',
    );
  }
  const isDefault = input.isDefault || count === 0;
  if (isDefault) {
    await db.customerAddress.updateMany({ where: { customerId }, data: { isDefault: false } });
  }
  return db.customerAddress.create({
    data: { customerId, ...addressData(input), isDefault },
    select: addressSelect,
  });
}

export function updateAddress(
  customerId: string,
  addressId: string,
  input: CustomerAddressInput,
): Promise<CustomerAddress> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.customerAddress.findFirst({
      where: { id: addressId, customerId },
      select: { isDefault: true },
    });
    if (!existing) throw HttpError.notFound('Address not found');
    // The default can only move to another address, never be removed.
    const isDefault = existing.isDefault || input.isDefault;
    if (isDefault && !existing.isDefault) {
      await tx.customerAddress.updateMany({ where: { customerId }, data: { isDefault: false } });
    }
    return tx.customerAddress.update({
      where: { id: addressId },
      data: { ...addressData(input), isDefault },
      select: addressSelect,
    });
  });
}

export function setDefaultAddress(customerId: string, addressId: string): Promise<void> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.customerAddress.findFirst({
      where: { id: addressId, customerId },
      select: { id: true },
    });
    if (!existing) throw HttpError.notFound('Address not found');
    await tx.customerAddress.updateMany({ where: { customerId }, data: { isDefault: false } });
    await tx.customerAddress.update({ where: { id: addressId }, data: { isDefault: true } });
  });
}

export function deleteAddress(customerId: string, addressId: string): Promise<void> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.customerAddress.findFirst({
      where: { id: addressId, customerId },
      select: { isDefault: true },
    });
    if (!existing) throw HttpError.notFound('Address not found');
    await tx.customerAddress.delete({ where: { id: addressId } });
    if (existing.isDefault) {
      const next = await tx.customerAddress.findFirst({
        where: { customerId },
        orderBy: { createdAt: 'desc' },
        select: { id: true },
      });
      if (next) {
        await tx.customerAddress.update({ where: { id: next.id }, data: { isDefault: true } });
      }
    }
  });
}
