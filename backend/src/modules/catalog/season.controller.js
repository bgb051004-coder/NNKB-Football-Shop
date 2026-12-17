import {
  createSeason,
  getSeason,
  listSeasons,
  updateSeason,
  updateSeasonStatus,
} from './season.service.js';

export async function listSeasonsController(req, res) {
  const result = await listSeasons(req.validatedQuery);
  return res.status(200).json({
    success: true,
    data: result,
    message: 'Season list retrieved successfully.',
  });
}

export async function getSeasonController(req, res) {
  const season = await getSeason(req.validatedParams.seasonId);
  return res.status(200).json({
    success: true,
    data: { season },
    message: 'Season retrieved successfully.',
  });
}

export async function createSeasonController(req, res) {
  const season = await createSeason(req.validatedBody);
  return res.status(201).json({
    success: true,
    data: { season },
    message: 'Season created successfully.',
  });
}

export async function updateSeasonController(req, res) {
  const season = await updateSeason(
    req.validatedParams.seasonId,
    req.validatedBody
  );
  return res.status(200).json({
    success: true,
    data: { season },
    message: 'Season updated successfully.',
  });
}

export async function updateSeasonStatusController(req, res) {
  const season = await updateSeasonStatus(
    req.validatedParams.seasonId,
    req.validatedBody.status
  );
  return res.status(200).json({
    success: true,
    data: { season },
    message: 'Season status updated successfully.',
  });
}
