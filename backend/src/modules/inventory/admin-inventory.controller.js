import {
  listAdminInventory,
  listAdminInventoryAdjustments,
} from './admin-inventory.service.js';

export async function listAdminInventoryController(req, res) {
  const result = await listAdminInventory(req.validatedQuery);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Admin inventory retrieved successfully.',
  });
}

export async function listAdminInventoryAdjustmentsController(req, res) {
  const result = await listAdminInventoryAdjustments(req.validatedQuery);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Inventory adjustment history retrieved successfully.',
  });
}
