import {
  listAdminProducts,
  getAdminProductById,
  updateAdminProduct,
} from './admin-product.service.js';
import {
  listAdminProductImageHistory,
  listAdminProductImages,
  retryAdminProductImageEmbedding,
  updateAdminProductWithImages,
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
        req.validatedBody
      );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin product updated successfully.',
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