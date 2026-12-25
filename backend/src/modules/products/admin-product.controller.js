import {
  bulkDeleteAdminProducts,
  copyAdminProduct,
  bulkCopyAdminProducts,
  adjustAdminProductVariantStock,
  listAdminProducts,
  getAdminProductById,
  updateAdminProduct,
  updateAdminProductStatus,
  updateAdminProductVariantStatus,
  createAdminProductVariant,
  deleteAdminProductVariant,
} from './admin-product.service.js';
import {
  listAdminProductImageHistory,
  listAdminProductImages,
  retryAdminProductImageEmbedding,
  updateAdminProductWithImages,
  createAdminProductWithImages,
} from './admin-product-images.service.js';

export async function listAdminProductsController(req, res) {
  const result = await listAdminProducts(req.validatedQuery);

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin product list retrieved successfully.',
  });
}

export async function getAdminProductController(req, res) {
  const result = await getAdminProductById(
    req.validatedParams.productId
  );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin product retrieved successfully.',
  });
}

export async function updateAdminProductController(req, res) {
  const result = req.validatedImageMutation
    ? await updateAdminProductWithImages(
        req.validatedParams.productId,
        req.validatedBody,
        req.validatedImageMutation,
        req.account.id
      )
    : await updateAdminProduct(
        req.validatedParams.productId,
        req.validatedBody,
        req.account.id
      );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin product updated successfully.',
  });
}

export async function adjustAdminProductVariantStockController(req, res) {
  const result = await adjustAdminProductVariantStock(
    req.validatedParams.productId,
    req.validatedParams.variantId,
    req.validatedBody.stockQuantity,
    req.account.id
  );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Product variant stock updated successfully.',
  });
}

export async function createAdminProductVariantController(req, res) {
  const result = await createAdminProductVariant(req.validatedParams.productId, req.validatedBody.size, req.account.id);
  return res.status(201).json({ success: true, data: result, message: 'Product variant created successfully.' });
}

export async function deleteAdminProductVariantController(req, res) {
  const result = await deleteAdminProductVariant(req.validatedParams.productId, req.validatedParams.variantId, req.account.id);
  return res.status(200).json({ success: true, data: result, message: 'Product variant deleted successfully.' });
}

export async function updateAdminProductStatusController(req, res) {
  const result = await updateAdminProductStatus(
    req.validatedParams.productId,
    req.validatedBody.status,
    req.account.id
  );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Product status updated successfully.',
  });
}

export async function updateAdminProductVariantStatusController(req, res) {
  const result = await updateAdminProductVariantStatus(
    req.validatedParams.productId,
    req.validatedParams.variantId,
    req.validatedBody.status,
    req.account.id
  );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Product variant status updated successfully.',
  });
}

export async function listAdminProductImagesController(req, res) {
  const result = await listAdminProductImages(
    req.validatedParams.productId,
    req.validatedQuery
  );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin product images retrieved successfully.',
  });
}

export async function getAdminProductImageHistoryController(req, res) {
  const result = await listAdminProductImageHistory(
    req.validatedParams.productId,
    req.validatedParams.imageId,
    req.validatedQuery
  );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Product image embedding history retrieved successfully.',
  });
}

export async function retryAdminProductImageEmbeddingController(req, res) {
  const result = await retryAdminProductImageEmbedding(
    req.validatedParams.productId,
    req.validatedParams.imageId,
    req.account.id
  );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Product image embedding retry started.',
  });
}

export async function bulkDeleteAdminProductsController(req, res) {
  const result = await bulkDeleteAdminProducts(
    req.validatedBody.productIds,
    req.account.id
  );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin bulk product deletion processed.',
  });
}


export async function createAdminProductController(req, res) {
  const result = await createAdminProductWithImages(
    req.validatedBody,
    req.validatedProductImages,
    req.account.id,
    req.validatedTryOn
  );

  return res.status(201).json({
    success: true,
    data: result,
    message: 'Admin product created successfully.',
  });
}


export async function copyAdminProductController(req, res) {
  const result = await copyAdminProduct(req.validatedParams.productId, req.account.id);
  return res.status(201).json({
    success: true,
    data: result,
    message: 'Admin product copied successfully.',
  });
}

export async function bulkCopyAdminProductsController(req, res) {
  const result = await bulkCopyAdminProducts(req.validatedBody.productIds, req.account.id);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin bulk product copy processed.',
  });
}
