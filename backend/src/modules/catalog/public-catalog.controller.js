import { listPublicCatalogEntries } from './public-catalog.service.js';

export function listPublicCatalogController(entity, label) {
  return async function listPublicCatalog(req, res) {
    const entries = await listPublicCatalogEntries(entity);
    return res.status(200).json({
      success: true,
      data: { [entity === 'category' ? 'categories' : `${entity}s`]: entries },
      message: `${label} catalog retrieved successfully.`,
    });
  };
}
