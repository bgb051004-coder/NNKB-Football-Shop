import prisma from '../../config/prisma.js';
import { AppError } from '../../utils/app-error.js';
import { productSelect, sanitizeProduct } from '../products/public-product.service.js';

function productNotFound() {
  return new AppError(404, 'PRODUCT_NOT_FOUND', 'Product not found.');
}

export async function listWishlist(accountId, { page, limit }) {
  const where = { accountId };
  const [totalItems, rows] = await prisma.$transaction([
    prisma.wishlist.count({ where }),
    prisma.wishlist.findMany({
      where,
      select: {
        createdAt: true,
        product: { select: { ...productSelect, status: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return {
    items: rows.map(({ createdAt, product: { status, ...product } }) => ({
      productId: product.id,
      createdAt,
      isAvailable: status === 'ACTIVE',
      product: sanitizeProduct(product),
    })),
    pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) },
  };
}

export async function addToWishlist(accountId, productId) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { status: true },
  });
  if (!product) throw productNotFound();
  if (product.status !== 'ACTIVE') {
    throw new AppError(422, 'PRODUCT_INACTIVE', 'This product is no longer available.');
  }

  try {
    // skipDuplicates keeps repeated and concurrent requests idempotent.
    const { count } = await prisma.wishlist.createMany({
      data: [{ accountId, productId }],
      skipDuplicates: true,
    });
    return { created: count === 1 };
  } catch (error) {
    // The product was deleted after the check above.
    if (error?.code === 'P2003') throw productNotFound();
    throw error;
  }
}

export async function removeFromWishlist(accountId, productId) {
  await prisma.wishlist.deleteMany({ where: { accountId, productId } });
}
