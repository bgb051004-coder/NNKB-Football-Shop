import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import test, { after } from 'node:test';
import { loadDevelopmentEnvironment } from '../src/config/development-environment.js';

loadDevelopmentEnvironment();
const [{ default: app }, { default: prisma }, { closeSessionPool, querySessionStore }] = await Promise.all([
  import('../src/app.js'), import('../src/config/prisma.js'), import('../src/config/session.js'),
]);
const suffix = randomUUID();
const origin = process.env.FRONTEND_URL || 'http://localhost:5173';
const ids = {};
let server;
let baseUrl;
let previousShipping;
let previousDailyCount;
let statisticDate;

async function makeSession(accountId) {
  const sid = randomUUID();
  const csrfToken = randomUUID();
  const expire = new Date(Date.now() + 3600000);
  const sess = { cookie: { originalMaxAge: 3600000, expires: expire.toISOString(), secure: false, httpOnly: true, path: '/', sameSite: 'lax' }, accountId, csrfToken };
  await querySessionStore('INSERT INTO public.user_sessions (sid, sess, expire) VALUES ($1, $2::json, $3)', [sid, JSON.stringify(sess), expire]);
  ids.sessions ??= [];
  ids.sessions.push(sid);
  const signature = createHmac('sha256', process.env.SESSION_SECRET).update(sid).digest('base64').replace(/=+$/, '');
  return { cookie: 'nnkb.sid=' + encodeURIComponent('s:' + sid + '.' + signature), csrfToken };
}

async function send(session, body, key) {
  const response = await fetch(baseUrl + '/api/v1/orders', {
    method: 'POST',
    headers: { Origin: origin, Cookie: session.cookie, 'X-CSRF-Token': session.csrfToken, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  });
  const raw = await response.text();
  return { response, data: raw ? JSON.parse(raw) : null };
}

test('checkout creates an order once, checks price and deducts inventory', async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  baseUrl = 'http://127.0.0.1:' + server.address().port;

  const customer = await prisma.account.create({ data: { fullName: 'Checkout test', email: 'checkout-' + suffix + '@example.test', passwordHash: 'unused', role: 'CUSTOMER', status: 'ACTIVE' }, select: { id: true } });
  ids.account = customer.id;
  const session = await makeSession(customer.id);
  const category = await prisma.category.create({ data: { name: 'Checkout ' + suffix, normalizedName: 'checkout-' + suffix, status: 'ACTIVE' }, select: { id: true } });
  ids.category = category.id;
  const team = await prisma.team.create({ data: { name: 'Checkout ' + suffix, normalizedName: 'checkout-team-' + suffix, status: 'ACTIVE' }, select: { id: true } });
  ids.team = team.id;
  const address = await prisma.address.create({ data: { customerId: customer.id, recipientName: 'Checkout', recipientPhone: '0912345678', province: 'Ha Noi', ward: 'Ward', detailAddress: 'Test address', isDefault: true }, select: { id: true } });
  ids.address = address.id;
  const product = await prisma.product.create({ data: { name: 'Checkout ' + suffix, categoryId: category.id, teamId: team.id, shirtType: 'HOME', price: 120000, status: 'ACTIVE', variants: { create: { size: 'M', stockQuantity: 5, status: 'ACTIVE' } } }, select: { id: true, variants: { select: { id: true } } } });
  ids.product = product.id;
  ids.variant = product.variants[0].id;

  previousShipping = await prisma.systemConfiguration.findUnique({ where: { configKey: 'shipping_fee' } });
  await prisma.systemConfiguration.upsert({ where: { configKey: 'shipping_fee' }, create: { configKey: 'shipping_fee', configValue: 30000 }, update: { configValue: 30000 } });
  const publicConfigResponse = await fetch(baseUrl + '/api/v1/checkout/config');
  const publicConfigPayload = await publicConfigResponse.json();
  assert.equal(publicConfigResponse.status, 200, JSON.stringify(publicConfigPayload));
  assert.equal(publicConfigPayload.data.shippingFee, 30000);
  statisticDate = new Date();
  statisticDate.setUTCHours(0, 0, 0, 0);
  previousDailyCount = await prisma.businessStatistic.findUnique({ where: { statisticDate_metricType_dimensionType_dimensionKey: { statisticDate, metricType: 'DAILY_ORDER_COUNT', dimensionType: 'ALL', dimensionKey: 'ALL' } } });
  const body = { addressId: address.id, items: [{ variantId: ids.variant, quantity: 2, expectedUnitPrice: 120000 }], coupon: null, expectedShippingFee: 30000 };
  const key = 'checkout-' + suffix;

  let result = await send(session, { ...body, items: [{ ...body.items[0], expectedUnitPrice: 100000 }] }, key);
  assert.equal(result.response.status, 422);
  assert.equal(await prisma.order.count({ where: { customerId: customer.id } }), 0);

  const concurrentCheckoutResults = await Promise.all([
    send(session, body, key),
    send(session, body, key),
  ]);
  assert.deepEqual(
    concurrentCheckoutResults.map(({ response }) => response.status).sort((a, b) => a - b),
    [200, 201]
  );
  const createdCheckout = concurrentCheckoutResults.find(({ response }) => response.status === 201);
  const replayedCheckout = concurrentCheckoutResults.find(({ response }) => response.status === 200);
  assert.equal(createdCheckout.data.data.order.totalAmount, '270000');
  ids.order = createdCheckout.data.data.order.id;
  assert.equal(replayedCheckout.data.data.order.id, ids.order);
  assert.equal(await prisma.order.count({ where: { customerId: customer.id } }), 1);
  assert.equal((await prisma.productVariant.findUnique({ where: { id: ids.variant } })).stockQuantity, 3);
  assert.equal(await prisma.inventoryAdjustment.count({ where: { orderId: ids.order, sourceType: 'ORDER_CREATED' } }), 1);

  // Checkout removes only the selected cart row; unselected rows stay in the cart.
  const selectionProduct = await prisma.product.create({
    data: {
      name: 'Checkout selection ' + suffix,
      categoryId: category.id,
      teamId: team.id,
      shirtType: 'AWAY',
      price: 80000,
      status: 'ACTIVE',
      variants: { create: [
        { size: 'M', stockQuantity: 4, status: 'ACTIVE' },
        { size: 'L', stockQuantity: 4, status: 'ACTIVE' },
      ] },
    },
    select: { id: true, variants: { select: { id: true, size: true } } },
  });
  ids.selectionProduct = selectionProduct.id;
  const selectionCart = await prisma.cart.create({
    data: {
      customerId: customer.id,
      items: { create: selectionProduct.variants.map((variant) => ({ variantId: variant.id, quantity: 1 })) },
    },
    include: { items: true },
  });
  const selectedCartItem = selectionCart.items.find((item) => item.variantId === selectionProduct.variants.find((variant) => variant.size === 'M').id);
  const unselectedCartItem = selectionCart.items.find((item) => item.id !== selectedCartItem.id);
  const selectedCheckoutBody = {
    addressId: address.id,
    items: [{
      variantId: selectedCartItem.variantId,
      quantity: 1,
      expectedUnitPrice: 80000,
      cartItemId: selectedCartItem.id,
      cartItemUpdatedAt: selectedCartItem.updatedAt.toISOString(),
    }],
    coupon: null,
    expectedShippingFee: 30000,
  };
  const selectedCheckout = await send(session, selectedCheckoutBody, 'checkout-selected-' + suffix);
  assert.equal(selectedCheckout.response.status, 201, JSON.stringify(selectedCheckout.data));
  ids.selectionOrder = selectedCheckout.data.data.order.id;
  const selectedOrderItems = await prisma.orderItem.findMany({ where: { orderId: ids.selectionOrder }, select: { variantId: true } });
  assert.deepEqual(selectedOrderItems.map((item) => item.variantId), [selectedCartItem.variantId]);
  const remainingCartItems = await prisma.cartItem.findMany({ where: { cartId: selectionCart.id } });
  assert.deepEqual(remainingCartItems.map((item) => item.id), [unselectedCartItem.id]);
  assert.equal(remainingCartItems[0].variantId, unselectedCartItem.variantId);
  assert.equal((await prisma.productVariant.findUnique({ where: { id: selectedCartItem.variantId } })).stockQuantity, 3);

  // Two different customers compete for the final unit of the same variant.
  const secondCustomer = await prisma.account.create({
    data: { fullName: 'Checkout race test', email: 'checkout-race-' + suffix + '@example.test', passwordHash: 'unused', role: 'CUSTOMER', status: 'ACTIVE' },
    select: { id: true },
  });
  ids.secondAccount = secondCustomer.id;
  const secondSession = await makeSession(secondCustomer.id);
  const secondAddress = await prisma.address.create({
    data: { customerId: secondCustomer.id, recipientName: 'Checkout race', recipientPhone: '0912345679', province: 'Ha Noi', ward: 'Ward', detailAddress: 'Race test address', isDefault: true },
    select: { id: true },
  });
  ids.secondAddress = secondAddress.id;

  const thirdCustomer = await prisma.account.create({
    data: { fullName: 'Checkout third race test', email: 'checkout-third-race-' + suffix + '@example.test', passwordHash: 'unused', role: 'CUSTOMER', status: 'ACTIVE' },
    select: { id: true },
  });
  ids.thirdAccount = thirdCustomer.id;
  const thirdSession = await makeSession(thirdCustomer.id);
  const thirdAddress = await prisma.address.create({
    data: { customerId: thirdCustomer.id, recipientName: 'Checkout third race', recipientPhone: '0912345680', province: 'Ha Noi', ward: 'Ward', detailAddress: 'Third race test address', isDefault: true },
    select: { id: true },
  });
  ids.thirdAddress = thirdAddress.id;

  const raceProduct = await prisma.product.create({
    data: { name: 'Checkout race ' + suffix, categoryId: category.id, teamId: team.id, shirtType: 'HOME', price: 150000, status: 'ACTIVE', variants: { create: { size: 'L', stockQuantity: 2, status: 'ACTIVE' } } },
    select: { id: true, variants: { select: { id: true } } },
  });
  ids.raceProduct = raceProduct.id;
  const raceVariantId = raceProduct.variants[0].id;
  ids.raceVariant = raceVariantId;
  const raceBody = {
    addressId: address.id,
    items: [{ variantId: raceVariantId, quantity: 1, expectedUnitPrice: 150000 }],
    coupon: null,
    expectedShippingFee: 30000,
  };
  const secondRaceBody = { ...raceBody, addressId: secondAddress.id };
  const thirdRaceBody = { ...raceBody, addressId: thirdAddress.id };
  const raceResults = await Promise.all([
    send(session, raceBody, 'checkout-stock-race-a-' + suffix),
    send(secondSession, secondRaceBody, 'checkout-stock-race-b-' + suffix),
    send(thirdSession, thirdRaceBody, 'checkout-stock-race-c-' + suffix),
  ]);
  assert.deepEqual(
    raceResults.map(({ response }) => response.status).sort((a, b) => a - b),
    [201, 201, 409],
  );
  ids.raceOrders = raceResults
    .filter(({ response }) => response.status === 201)
    .map(({ data }) => data.data.order.id);
  assert.equal(await prisma.order.count({ where: { id: { in: ids.raceOrders } } }), 2);
  assert.equal((await prisma.productVariant.findUnique({ where: { id: raceVariantId } })).stockQuantity, 0);
  assert.equal(await prisma.inventoryAdjustment.count({ where: { orderId: { in: ids.raceOrders }, sourceType: 'ORDER_CREATED' } }), 2);

  // Two different customers compete for the final use of one coupon.
  const coupon = await prisma.coupon.create({
    data: {
      code: 'RACE-' + suffix.slice(0, 8).toUpperCase(),
      discountType: 'PERCENTAGE',
      discountValue: 10n,
      minOrderAmount: 0n,
      startAt: new Date(Date.now() - 60_000),
      endAt: new Date(Date.now() + 3_600_000),
      usageLimit: 1,
      usedCount: 0,
      status: 'ACTIVE',
    },
    select: { id: true, code: true },
  });
  ids.coupon = coupon.id;
  const couponRaceBodyA = {
    addressId: address.id,
    items: [{ variantId: ids.variant, quantity: 1, expectedUnitPrice: 120000 }],
    coupon: { code: coupon.code },
    expectedShippingFee: 30000,
  };
  const couponRaceBodyB = { ...couponRaceBodyA, addressId: secondAddress.id };
  const couponRaceResults = await Promise.all([
    send(session, couponRaceBodyA, 'checkout-coupon-race-a-' + suffix),
    send(secondSession, couponRaceBodyB, 'checkout-coupon-race-b-' + suffix),
  ]);
  assert.deepEqual(
    couponRaceResults.map(({ response }) => response.status).sort((a, b) => a - b),
    [201, 422],
  );
  const successfulCouponRace = couponRaceResults.find(({ response }) => response.status === 201);
  const rejectedCouponRace = couponRaceResults.find(({ response }) => response.status === 422);
  ids.couponOrder = successfulCouponRace.data.data.order.id;
  assert.equal(rejectedCouponRace.data.error.code, 'COUPON_INVALID');
  assert.equal(await prisma.order.count({ where: { couponId: coupon.id } }), 1);
  assert.equal((await prisma.coupon.findUnique({ where: { id: coupon.id } })).usedCount, 1);
  assert.equal((await prisma.productVariant.findUnique({ where: { id: ids.variant } })).stockQuantity, 2);
  assert.equal(await prisma.inventoryAdjustment.count({ where: { orderId: ids.couponOrder, sourceType: 'ORDER_CREATED' } }), 1);

  // Replaying an idempotent checkout that contains a coupon must not consume it twice.
  const replayCoupon = await prisma.coupon.create({
    data: {
      code: 'REPLAY-' + suffix.slice(0, 8).toUpperCase(),
      discountType: 'FIXED_AMOUNT',
      discountValue: 5000n,
      minOrderAmount: 0n,
      startAt: new Date(Date.now() - 60_000),
      endAt: new Date(Date.now() + 3_600_000),
      usageLimit: 5,
      usedCount: 0,
      status: 'ACTIVE',
    },
    select: { id: true, code: true },
  });
  ids.replayCoupon = replayCoupon.id;
  const replayBody = {
    addressId: address.id,
    items: [{ variantId: ids.variant, quantity: 1, expectedUnitPrice: 120000 }],
    coupon: { code: replayCoupon.code },
    expectedShippingFee: 30000,
  };
  const replayKey = 'checkout-coupon-replay-' + suffix;
  const replayResults = await Promise.all([
    send(session, replayBody, replayKey),
    send(session, replayBody, replayKey),
  ]);
  assert.deepEqual(
    replayResults.map(({ response }) => response.status).sort((a, b) => a - b),
    [200, 201],
  );
  const replayCreated = replayResults.find(({ response }) => response.status === 201);
  const replayDuplicate = replayResults.find(({ response }) => response.status === 200);
  ids.replayOrder = replayCreated.data.data.order.id;
  assert.equal(replayDuplicate.data.data.order.id, ids.replayOrder);
  assert.equal(await prisma.order.count({ where: { idempotencyKey: replayKey, customerId: customer.id } }), 1);
  assert.equal((await prisma.coupon.findUnique({ where: { id: replayCoupon.id } })).usedCount, 1);
  assert.equal(await prisma.inventoryAdjustment.count({ where: { orderId: ids.replayOrder, sourceType: 'ORDER_CREATED' } }), 1);
});

after(async () => {
  try {
    if (server) await new Promise((resolve) => { server.close(resolve); server.closeAllConnections?.(); });
    for (const sid of ids.sessions ?? []) await querySessionStore('DELETE FROM public.user_sessions WHERE sid = $1', [sid]);
    await prisma.$transaction(async (tx) => {
      for (const orderId of [ids.order, ids.selectionOrder, ...(ids.raceOrders ?? []), ids.couponOrder, ids.replayOrder].filter(Boolean)) {
        await tx.inventoryAdjustment.deleteMany({ where: { orderId } });
        await tx.notification.deleteMany({ where: { relatedEntityId: orderId } });
        await tx.order.deleteMany({ where: { id: orderId } });
      }
      for (const couponId of [ids.coupon, ids.replayCoupon].filter(Boolean)) await tx.coupon.deleteMany({ where: { id: couponId } });
      if (ids.raceVariant) {
        await tx.notification.deleteMany({ where: { relatedEntityId: ids.raceVariant } });
      }
      if (ids.account) await tx.cartItem.deleteMany({ where: { cart: { customerId: ids.account } } });
      for (const productId of [ids.product, ids.selectionProduct, ids.raceProduct].filter(Boolean)) {
        await tx.product.deleteMany({ where: { id: productId } });
      }
      for (const addressId of [ids.address, ids.secondAddress, ids.thirdAddress].filter(Boolean)) {
        await tx.address.deleteMany({ where: { id: addressId } });
      }
      if (ids.category) await tx.category.deleteMany({ where: { id: ids.category } });
      if (ids.team) await tx.team.deleteMany({ where: { id: ids.team } });
      for (const accountId of [ids.account, ids.secondAccount, ids.thirdAccount].filter(Boolean)) await tx.account.deleteMany({ where: { id: accountId } });
      if (previousDailyCount) await tx.businessStatistic.update({ where: { id: previousDailyCount.id }, data: { metricValue: previousDailyCount.metricValue } });
      else if (statisticDate) await tx.businessStatistic.deleteMany({ where: { statisticDate, metricType: 'DAILY_ORDER_COUNT', dimensionType: 'ALL', dimensionKey: 'ALL' } });
      if (previousShipping) await tx.systemConfiguration.update({ where: { configKey: 'shipping_fee' }, data: { configValue: previousShipping.configValue, description: previousShipping.description } });
      else await tx.systemConfiguration.deleteMany({ where: { configKey: 'shipping_fee' } });
    });
  } finally {
    await closeSessionPool();
    await prisma.$disconnect();
  }
});
