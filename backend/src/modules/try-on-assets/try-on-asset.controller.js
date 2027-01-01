import {
  listTryOnAssets,
  listAdminProductTryOnAssets,
  replaceAdminProductTryOnAssets,
  listPublicProductTryOnAssets,
} from './try-on-asset.service.js';

export async function listTryOnAssetsController(req, res) {
  const result = await listTryOnAssets(req.validatedQuery);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Try-On assets retrieved successfully.',
  });
}

export async function listAdminProductTryOnAssetsController(req, res) {
  const result = await listAdminProductTryOnAssets(req.validatedParams.productId);
  return res.status(200).json({
    success: true,
    data: { items: result },
    message: 'Product Try-On assets retrieved successfully.',
  });
}

export async function replaceAdminProductTryOnAssetsController(req, res) {
  const result = await replaceAdminProductTryOnAssets(
    req.validatedParams.productId,
    req.validatedBody.assets
  );
  return res.status(200).json({
    success: true,
    data: { items: result },
    message: 'Product Try-On assets updated successfully.',
  });
}

export async function listPublicProductTryOnAssetsController(req, res) {
  const result = await listPublicProductTryOnAssets(req.validatedParams.productId);
  return res.status(200).json({
    success: true,
    data: { items: result },
    message: 'Product Try-On assets retrieved successfully.',
  });
}
