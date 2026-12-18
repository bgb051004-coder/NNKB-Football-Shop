
import {
  listPublicProducts,
  getPublicProductById,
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
