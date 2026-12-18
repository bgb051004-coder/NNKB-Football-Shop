import {
  listAdminProducts,
  getAdminProductById,
  updateAdminProduct,
} from './admin-product.service.js';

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
  const result = await updateAdminProduct(
    req.validatedParams.productId,
    req.validatedBody
  );

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin product updated successfully.',
  });
}