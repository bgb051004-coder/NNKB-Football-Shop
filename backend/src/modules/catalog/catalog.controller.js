import {
  createCatalogEntry,
  getCatalogEntry,
  listCatalogEntries,
  updateCatalogEntry,
  updateCatalogStatus,
} from './catalog.service.js';

function entityHandlers(entity, label) {
  return {
    async list(req, res) {
      const result = await listCatalogEntries(entity, req.validatedQuery);
      return res.status(200).json({
        success: true,
        data: result,
        message: `${label} list retrieved successfully.`,
      });
    },
    async get(req, res) {
      const entry = await getCatalogEntry(entity, req.validatedParams.catalogId);
      return res.status(200).json({
        success: true,
        data: { [entity]: entry },
        message: `${label} retrieved successfully.`,
      });
    },
    async create(req, res) {
      const entry = await createCatalogEntry(entity, req.validatedBody);
      return res.status(201).json({
        success: true,
        data: { [entity]: entry },
        message: `${label} created successfully.`,
      });
    },
    async update(req, res) {
      const entry = await updateCatalogEntry(
        entity,
        req.validatedParams.catalogId,
        req.validatedBody
      );
      return res.status(200).json({
        success: true,
        data: { [entity]: entry },
        message: `${label} updated successfully.`,
      });
    },
    async updateStatus(req, res) {
      const entry = await updateCatalogStatus(
        entity,
        req.validatedParams.catalogId,
        req.validatedBody.status
      );
      return res.status(200).json({
        success: true,
        data: { [entity]: entry },
        message: `${label} status updated successfully.`,
      });
    },
  };
}

export const categoryController = entityHandlers('category', 'Category');
export const teamController = entityHandlers('team', 'Team');
