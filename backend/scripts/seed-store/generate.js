// Sinh dữ liệu mẫu thuần trong bộ nhớ: cùng randomSeed và cùng thời điểm thì cho cùng kết quả.
import { createHash } from 'node:crypto';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const VN_OFFSET = 7 * HOUR;
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
const TYPE_LABEL = { HOME: 'sân nhà', AWAY: 'sân khách', THIRD: 'thứ ba', GOALKEEPER: 'thủ môn' };
const TYPE_CODE = { HOME: 'HOME', AWAY: 'AWAY', THIRD: '3RD', GOALKEEPER: 'GK' };
const ID_KINDS = {
  account: 1, address: 2, category: 3, team: 4, season: 5, product: 6, variant: 7, coupon: 8,
  order: 9, orderItem: 10, history: 11, adjustment: 12, failure: 13, payment: 14,
};

export const SEED_ID_PREFIX = '5eed';
export const seedId = (kind, index) =>
  `${SEED_ID_PREFIX}00${ID_KINDS[kind].toString(16).padStart(2, '0')}-0000-4000-8000-${index.toString(16).padStart(12, '0')}`;

function createRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min, max) => min + Math.floor(next() * (max - min + 1));
  const pick = (list) => list[int(0, list.length - 1)];
  // entries: [[value, weight], ...]
  const weighted = (entries) => {
    let left = next() * entries.reduce((sum, [, weight]) => sum + weight, 0);
    for (const [value, weight] of entries) if ((left -= weight) < 0) return value;
    return entries.at(-1)[0];
  };
  return { next, int, pick, weighted, chance: (p) => next() < p };
}

const vnDay = (time) => new Date(time + VN_OFFSET).toISOString().slice(0, 10);
const vnHour = (time) => new Date(time + VN_OFFSET).getUTCHours();
const vnMidnight = (day) => Date.parse(`${day}T00:00:00+07:00`);
const slug = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/gu, 'd').toLowerCase().replace(/[^a-z]/g, '');

function productPlan(config) {
  const real = config.teams.filter((team) => !team.fictional);
  const fictional = config.teams.length - real.length;
  const withFour = config.totals.products - fictional * 2 - real.length * 3;
  if (withFour < 0 || withFour > real.length) throw new Error('Số đội không chia được thành 2-4 mẫu mỗi đội.');
  const fourTeams = new Set([...real].sort((a, b) => a.tier.localeCompare(b.tier)).slice(0, withFour).map((team) => team.code));
  const extraTypes = ['AWAY', 'THIRD', 'GOALKEEPER'];

  return config.teams.flatMap((team, index) => {
    const extra = extraTypes[index % 3];
    const olderYear = index % 3 === 2 ? 2024 : 2025;
    if (team.fictional) return [[team, 2026, 'HOME', 'fan'], index % 2 ? [team, 2025, 'HOME', 'fan'] : [team, 2026, 'AWAY', 'fan']];
    if (fourTeams.has(team.code)) {
      return [[team, 2026, 'HOME', 'fan'], [team, 2026, 'HOME', 'player'], [team, 2026, extra, index % 2 ? 'fan' : 'player'], [team, olderYear, 'HOME', 'fan']];
    }
    return [[team, 2026, 'HOME', index % 4 === 3 ? 'player' : 'fan'], [team, 2026, extra, 'fan'], [team, olderYear, index % 2 ? 'AWAY' : 'HOME', 'fan']];
  });
}

export function generateStoreData({ config, provinces, now }) {
  const random = createRandom(config.randomSeed);
  const endTime = now.getTime();
  const startTime = vnMidnight(`${Number(vnDay(endTime).slice(0, 4)) - 1}${vnDay(endTime).slice(4)}`.replace('-02-29', '-02-28'));
  const at = (time) => new Date(time);

  // Tài khoản và địa chỉ
  const phones = new Set();
  const newPhone = () => {
    let phone;
    do phone = random.pick(config.names.phonePrefixes) + String(random.int(0, 9_999_999)).padStart(7, '0'); while (phones.has(phone));
    phones.add(phone);
    return phone;
  };
  const admins = config.admins.map((fullName, index) => ({
    id: seedId('account', index + 1), fullName, email: `quantri${index + 1}@${config.emailDomain}`, phone: newPhone(),
    role: 'ADMIN', status: 'ACTIVE', createdAt: at(startTime - 240 * DAY), updatedAt: at(startTime - 240 * DAY),
  }));
  if (admins.length !== config.totals.admins) throw new Error('Số quản trị viên trong cấu hình không khớp.');

  const provinceWeights = provinces.map((province) => [province, province.populationThousand * (config.provinceBoost[province.name] ?? 1)]);
  const familyWeights = Object.entries(config.names.family);
  const customers = [];
  const addresses = [];
  for (let index = 0; index < config.totals.customers; index += 1) {
    const { middle, given } = config.names[random.chance(0.6) ? 'male' : 'female'];
    const [last, mid, first] = [random.weighted(familyWeights), random.pick(middle), random.pick(given)];
    const createdAt = at(random.chance(0.35)
      ? startTime - random.next() * 200 * DAY
      : startTime + random.next() * (endTime - startTime - 5 * DAY));
    const customer = {
      id: seedId('account', 1000 + index), fullName: `${last} ${mid} ${first}`,
      email: `${slug(first)}.${slug(last)}${String(index + 1).padStart(3, '0')}@${config.emailDomain}`,
      phone: newPhone(), role: 'CUSTOMER', status: 'ACTIVE', createdAt, updatedAt: createdAt,
    };
    customers.push(customer);
    const addressCount = random.chance(0.18) ? 2 : 1;
    const home = random.weighted(provinceWeights);
    for (let number = 0; number < addressCount; number += 1) {
      const province = number === 0 || random.chance(0.6) ? home : random.weighted(provinceWeights);
      addresses.push({
        id: seedId('address', addresses.length + 1), customerId: customer.id,
        recipientName: customer.fullName, recipientPhone: customer.phone,
        province: province.name, ward: random.pick(province.wards),
        detailAddress: `Số ${random.int(1, 320)} ${random.pick(config.names.streets)}`,
        isDefault: number === 0, createdAt, updatedAt: createdAt,
      });
    }
  }
  const regionOf = new Map(provinces.map((province) => [province.name, province.region]));
  const addressesOf = Map.groupBy(addresses, (address) => address.customerId);

  // Danh mục, đội, mùa, sản phẩm
  const catalogTime = at(startTime - 239 * DAY);
  const dated = { status: 'ACTIVE', createdAt: catalogTime, updatedAt: catalogTime };
  const categories = [
    { id: seedId('category', 1), version: 'fan', name: 'Áo bản fan', description: 'Áo dành cho người hâm mộ, form suông, dễ mặc hằng ngày.', ...dated },
    { id: seedId('category', 2), version: 'player', name: 'Áo bản player', description: 'Áo dáng ôm, chất vải nhẹ như áo thi đấu.', ...dated },
  ];
  const teams = config.teams.map((team, index) => ({
    id: seedId('team', index + 1), name: team.name, description: `${team.fullName}. Quốc gia: ${team.country}.`, ...dated,
  }));
  const seasons = [2024, 2025, 2026].map((year) => ({
    id: seedId('season', year), name: `Mùa giải ${year}/${year + 1}`, description: null, startYear: year, endYear: year + 1, ...dated,
  }));
  const teamIdByCode = new Map(config.teams.map((team, index) => [team.code, teams[index].id]));

  const seasonLaunch = Date.parse('2026-06-15T09:00:00+07:00');
  const products = [];
  const variants = [];
  const adjustments = [];
  const saleInfo = [];
  const addAdjustment = (variant, sourceType, delta, time, orderId = null) => {
    const createdTime = Math.max(time, (variant.lastTime ?? 0) + 1);
    adjustments.push({
      id: seedId('adjustment', adjustments.length + 1), variantId: variant.id, orderId, sourceType,
      adminId: sourceType === 'MANUAL' ? random.pick(admins).id : null,
      quantityBefore: variant.stock, quantityAfter: variant.stock + delta, createdAt: at(createdTime),
    });
    variant.stock += delta;
    variant.lastTime = createdTime;
  };

  productPlan(config).forEach(([team, year, shirtType, version], index) => {
    const rule = config.price;
    const price = Math.round((rule.fanBase[team.tier] * rule.seasonMultiplier[year]
      * (version === 'player' ? rule.playerMultiplier : 1) + rule.typeExtra[shirtType]) / rule.roundTo) * rule.roundTo;
    let createdTime = year === 2026 ? seasonLaunch + random.next() * 75 * DAY : startTime - random.int(20, 200) * DAY;
    if (year === 2026 && index % 23 === 5) createdTime = endTime - random.int(3, 24) * DAY;
    createdTime = Math.min(createdTime, endTime - 3 * DAY);
    const season = `${year}/${year + 1}`;
    const product = {
      id: seedId('product', index + 1),
      productCode: `${team.code}${year % 100}-${TYPE_CODE[shirtType]}-${version.toUpperCase()}`,
      name: `Áo ${TYPE_LABEL[shirtType]} ${team.name} ${year}/${(year + 1) % 100} bản ${version}`,
      description: `Áo ${TYPE_LABEL[shirtType]} ${team.name} mùa ${season}. ${version === 'player'
        ? 'Bản player: dáng ôm người, vải mỏng nhẹ, nên tăng một cỡ nếu thích mặc rộng.'
        : 'Bản fan: dáng suông, vải thoáng, hợp mặc hằng ngày.'} Số áo để trung tính, không in tên cầu thủ.`,
      categoryId: categories.find((category) => category.version === version).id,
      teamId: teamIdByCode.get(team.code), seasonId: seedId('season', year),
      shirtType, price, unit: 'Cái', status: 'ACTIVE', createdAt: at(createdTime), updatedAt: at(createdTime),
    };
    products.push(product);
    const productVariants = SIZES.map((size) => {
      const variant = {
        id: seedId('variant', variants.length + 1), productId: product.id, size, status: 'ACTIVE',
        createdAt: product.createdAt, updatedAt: product.createdAt, stock: 0,
      };
      variants.push(variant);
      addAdjustment(variant, 'MANUAL', random.int(...config.initialStock[size]), createdTime);
      return variant;
    });
    const weight = { A: 3, B: 1, C: 1.2 }[team.tier] * (0.5 + random.next() * 1.3) * (year === 2026 ? 1.5 : 1);
    saleInfo.push({ product, variants: productVariants, weight, createdTime });
  });

  const coupons = config.coupons.map((coupon, index) => {
    const startAt = at(coupon.from ? vnMidnight(coupon.from) : startTime - 30 * DAY);
    const endAt = at(coupon.to ? vnMidnight(coupon.to) + DAY - 1000 : endTime + 180 * DAY);
    return {
      id: seedId('coupon', index + 1), code: coupon.code, description: coupon.description,
      discountType: coupon.type, discountValue: BigInt(coupon.value), minOrderAmount: BigInt(coupon.min),
      maxDiscountAmount: coupon.max === null ? null : BigInt(coupon.max), startAt, endAt,
      usageLimit: null, usedCount: 0, status: 'ACTIVE', createdAt: startAt, updatedAt: startAt, share: coupon.share,
    };
  });

  // Thời điểm đặt đơn
  const dayWeights = [];
  for (let time = startTime; time < endTime; time += DAY) {
    const day = vnDay(time);
    const weekday = new Date(time + VN_OFFSET).getUTCDay();
    let weight = (weekday === 0 || weekday === 6 ? 1.25 : 1) * (0.8 + 0.4 * (time - startTime) / (endTime - startTime));
    for (const peak of config.peaks) {
      if (peak.monthDay ? day.endsWith(peak.monthDay) : day >= peak.from && day <= peak.to) weight *= peak.multiplier;
    }
    dayWeights.push([time, weight]);
  }
  const hourWeights = Array.from({ length: 17 }, (_, index) => [index + 7, [1, 2, 3, 4, 5, 5, 4, 3, 3, 3, 3, 4, 6, 8, 9, 7, 3][index]]);
  const orderTimes = [];
  while (orderTimes.length < config.totals.orders) {
    const time = random.weighted(dayWeights) + random.weighted(hourWeights) * HOUR + random.int(0, HOUR - 1);
    if (time < endTime - HOUR) orderTimes.push(time);
  }
  orderTimes.sort((a, b) => a - b);

  // Giờ làm việc của shop: 8h-18h
  const workTime = (time) => {
    const hour = vnHour(time);
    if (hour >= 8 && hour < 18) return time;
    return vnMidnight(vnDay(hour < 8 ? time : time + DAY)) + 8 * HOUR + random.int(0, 2 * HOUR);
  };

  const customerInfo = customers.map((customer) => ({ customer, weight: 0.2 + random.next() ** 3 * 4 }));
  const orders = [];
  const orderItems = [];
  const histories = [];
  const failures = [];
  const payments = [];
  const statistics = new Map();
  const pendingRestores = [];
  const variantById = new Map(variants.map((variant) => [variant.id, variant]));

  const addStatistic = (time, metricType, dimensionType, dimensionKey, label, amount) => {
    const day = new Date(time).toISOString().slice(0, 10);
    const key = [day, metricType, dimensionKey].join('|');
    const row = statistics.get(key) ?? {
      statisticDate: new Date(`${day}T00:00:00Z`), metricType, dimensionType, dimensionKey, dimensionLabelSnapshot: label, metricValue: 0n,
    };
    row.metricValue += amount;
    statistics.set(key, row);
  };
  const applyRestores = (until) => {
    pendingRestores.sort((a, b) => a.time - b.time);
    while (pendingRestores.length && pendingRestores[0].time <= until) {
      const restore = pendingRestores.shift();
      for (const item of restore.items) addAdjustment(variantById.get(item.variantId), restore.sourceType, item.quantity, restore.time, restore.orderId);
    }
  };

  const pickItems = (time) => {
    const available = saleInfo.filter((info) => info.createdTime < time).map((info) => [info, info.weight]);
    const lineCount = random.weighted([[1, 58], [2, 28], [3, 10], [4, 4]]);
    const chosen = new Map();
    while (chosen.size < lineCount) {
      const info = random.weighted(available);
      const quantity = random.weighted([[1, 88], [2, 10], [3, 2]]);
      const variant = info.variants[SIZES.indexOf(random.weighted(Object.entries(config.sizeWeight)))];
      if (chosen.has(variant.id)) continue;
      if (variant.stock < quantity) {
        // Hết cỡ: có lúc shop nhập thêm, có lúc khách chọn áo khác.
        if (random.chance(0.4)) continue;
        addAdjustment(variant, 'MANUAL', config.restockQuantity[variant.size], time - 10 * MINUTE);
      }
      chosen.set(variant.id, { product: info.product, variant, quantity });
    }
    return [...chosen.values()];
  };

  orderTimes.forEach((time, index) => {
    applyRestores(time);
    const eligible = customerInfo.filter((info) => info.customer.createdAt.getTime() < time).map((info) => [info.customer, info.weight]);
    const customer = random.weighted(eligible);
    const address = random.pick(addressesOf.get(customer.id));
    const region = regionOf.get(address.province);
    const id = seedId('order', index + 1);
    const idempotencyKey = `seed-order-${String(index + 1).padStart(5, '0')}`;

    const items = pickItems(time).map(({ product, variant, quantity }) => {
      addAdjustment(variant, 'ORDER_CREATED', -quantity, time, id);
      return {
        orderId: id, productId: product.id, variantId: variant.id,
        productCodeSnapshot: product.productCode, productNameSnapshot: product.name, shirtTypeSnapshot: product.shirtType,
        sizeSnapshot: variant.size, unitPrice: product.price, quantity, lineTotal: BigInt(product.price) * BigInt(quantity),
      };
    });
    for (const item of items) orderItems.push({ id: seedId('orderItem', orderItems.length + 1), ...item });

    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0n);
    const coupon = coupons.find((item) => time >= item.startAt.getTime() && time <= item.endAt.getTime()
      && subtotal >= item.minOrderAmount && random.chance(item.share)) ?? null;
    let discountAmount = 0n;
    if (coupon) {
      discountAmount = coupon.discountType === 'PERCENTAGE' ? (subtotal * coupon.discountValue) / 100n : coupon.discountValue;
      if (coupon.maxDiscountAmount !== null && discountAmount > coupon.maxDiscountAmount) discountAmount = coupon.maxDiscountAmount;
      coupon.usedCount += 1;
    }
    const shippingFee = BigInt(config.shippingFee[region]);
    const paymentMethod = random.chance(config.bankTransferShare) ? 'BANK_TRANSFER' : 'COD';
    const order = {
      id, customerId: customer.id, sourceAddressId: address.id, status: 'PENDING_CONFIRMATION', paymentMethod, paymentStatus: 'UNPAID',
      subtotal, discountAmount, shippingFee, totalAmount: subtotal - discountAmount + shippingFee,
      couponId: coupon?.id ?? null, couponCodeSnapshot: coupon?.code ?? null,
      recipientNameSnapshot: address.recipientName, recipientPhoneSnapshot: address.recipientPhone,
      provinceSnapshot: address.province, wardSnapshot: address.ward, detailAddressSnapshot: address.detailAddress,
      idempotencyKey, requestHash: createHash('sha256').update(idempotencyKey).digest('hex'), createdAt: at(time), updatedAt: at(time),
    };
    orders.push(order);
    addStatistic(time, 'DAILY_ORDER_COUNT', 'ALL', 'ALL', 'All orders', 1n);

    const record = (eventTime, oldStatus, newStatus, actor, reason = null) => {
      histories.push({
        id: seedId('history', histories.length + 1), orderId: id, oldStatus, newStatus,
        changedByAccountId: actor?.id ?? null,
        changedByNameSnapshot: actor ? (actor.role === 'ADMIN' ? actor.fullName : 'Customer') : 'System',
        reason, createdAt: at(eventTime),
      });
      order.status = newStatus;
      order.updatedAt = at(eventTime);
    };
    const restore = (eventTime, sourceType) => {
      pendingRestores.push({ time: eventTime, sourceType, orderId: id, items });
      if (coupon) coupon.usedCount -= 1;
    };
    record(time, null, 'PENDING_CONFIRMATION', null, 'Customer placed the order.');

    const waiting = time > endTime - 2 * DAY && random.chance(0.45);
    // Mỗi bước chỉ xảy ra nếu đã tới giờ, nên các đơn mới nhất còn đang xử lý.
    let clock;
    if (paymentMethod === 'BANK_TRANSFER') {
      const outcome = random.weighted([['paid', 88], ['expired', 9], ['cancelled', 3]]);
      if (outcome === 'expired') {
        clock = time + 30 * MINUTE + random.int(1000, MINUTE);
        record(clock, 'PENDING_CONFIRMATION', 'CANCELLED', null, 'Quá hạn thanh toán chuyển khoản 30 phút.');
        return restore(clock, 'ORDER_CANCELLED');
      }
      clock = time + random.int(3 * MINUTE, 25 * MINUTE);
      if (outcome === 'cancelled') {
        record(clock, 'PENDING_CONFIRMATION', 'CANCELLED', customer, random.pick(config.reasons.customerCancel));
        return restore(clock, 'ORDER_CANCELLED');
      }
      record(clock, 'PENDING_CONFIRMATION', 'PENDING_CONFIRMATION', random.pick(admins), 'Đã nhận được chuyển khoản.');
      order.paymentStatus = 'PAID';
      if (waiting) return undefined;
      clock = workTime(clock + random.int(10 * MINUTE, 4 * HOUR));
    } else {
      if (waiting) return undefined;
      const outcome = random.weighted([['confirmed', 90], ['cancelled', 6], ['rejected', 4]]);
      clock = outcome === 'cancelled' ? time + random.int(5 * MINUTE, 3 * HOUR) : workTime(time + random.int(20 * MINUTE, 6 * HOUR));
      if (outcome !== 'confirmed') {
        if (clock >= endTime) return undefined;
        const cancelled = outcome === 'cancelled';
        record(clock, 'PENDING_CONFIRMATION', cancelled ? 'CANCELLED' : 'REJECTED', cancelled ? customer : random.pick(admins),
          random.pick(cancelled ? config.reasons.customerCancel : config.reasons.reject));
        return restore(clock, cancelled ? 'ORDER_CANCELLED' : 'ORDER_REJECTED');
      }
    }
    if (clock >= endTime) return undefined;
    record(clock, 'PENDING_CONFIRMATION', 'CONFIRMED', random.pick(admins));

    clock = workTime(clock + random.int(3 * HOUR, 26 * HOUR));
    if (clock >= endTime) return undefined;
    record(clock, 'CONFIRMED', 'SHIPPING', random.pick(admins));

    const travel = { 'noi-thanh': [1, 2], nam: [2, 3], trung: [2, 4], bac: [3, 5] }[region];
    clock = workTime(clock + random.int(travel[0] * DAY, travel[1] * DAY));
    const failureCount = random.weighted([[0, 88], [1, 7], [2, 2], [3, paymentMethod === 'COD' ? 3 : 1]]);
    for (let attempt = 0; attempt < failureCount; attempt += 1) {
      if (clock >= endTime) return undefined;
      failures.push({
        id: seedId('failure', failures.length + 1), orderId: id, adminId: random.pick(admins).id,
        reason: random.pick(config.reasons.deliveryFailure), attemptedAt: at(clock),
      });
      clock = workTime(clock + (failureCount === 3 && attempt === 2 ? random.int(HOUR, 5 * HOUR) : random.int(20 * HOUR, 30 * HOUR)));
    }
    if (clock >= endTime) return undefined;
    if (failureCount === 3) {
      record(clock, 'SHIPPING', 'CANCELLED', random.pick(admins), config.reasons.failedThreeTimes);
      return restore(clock, 'DELIVERY_FAILURE_CANCELLED');
    }
    record(clock, 'SHIPPING', 'DELIVERED', random.pick(admins));
    addStatistic(clock, 'DAILY_REVENUE', 'ALL', 'ALL', 'Tất cả sản phẩm', order.totalAmount);
    for (const [productId, lines] of Map.groupBy(items, (item) => item.productId)) {
      addStatistic(clock, 'DAILY_PRODUCT_SALES', 'PRODUCT', productId, lines[0].productNameSnapshot, BigInt(lines.reduce((sum, line) => sum + line.quantity, 0)));
    }
    if (paymentMethod === 'COD') {
      const paidTime = workTime(clock + random.int(HOUR, 20 * HOUR));
      if (paidTime < endTime) {
        payments.push({
          id: seedId('payment', payments.length + 1), orderId: id, amount: order.totalAmount,
          confirmedByAdminId: random.pick(admins).id, paidAt: at(paidTime),
        });
        order.paymentStatus = 'PAID';
        order.updatedAt = at(paidTime);
      }
    }
    return undefined;
  });
  applyRestores(endTime);

  return {
    accounts: [...admins, ...customers], addresses, categories, teams, seasons, products,
    variants: variants.map(({ stock, lastTime, ...variant }) => ({ ...variant, stockQuantity: stock, updatedAt: at(lastTime) })),
    coupons: coupons.map(({ share: _share, ...coupon }) => coupon),
    orders, orderItems, histories, adjustments, failures, payments, statistics: [...statistics.values()],
  };
}
