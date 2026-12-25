
import {
  listPublicProducts,
  getPublicProductById,
  listRelatedProducts,
  suggestPublicProducts,
} from './public-product.service.js';

export async function listPublicProductsController(req, res) {
  const result = await listPublicProducts(req.validatedQuery);

  return res.status(200).json({
    success: true,
    data: result,
    message: 'Products retrieved successfully.',
  });
}

export async function getPublicProductController(req, res) {
  const product = await getPublicProductById(
    req.validatedParams.productId
  );

  return res.status(200).json({
    success: true,
    data: { product },
    message: 'Product retrieved successfully.',
  });
}

export async function suggestPublicProductsController(req, res) {
  const items = await suggestPublicProducts(req.validatedQuery);

  return res.status(200).json({
    success: true,
    data: { items },
    message: 'Product suggestions retrieved successfully.',
  });
}

export async function listRelatedProductsController(req, res) {
  const items = await listRelatedProducts(req.validatedParams.productId);

  return res.status(200).json({
    success: true,
    data: { items },
    message: 'Related products retrieved successfully.',
  });
}
