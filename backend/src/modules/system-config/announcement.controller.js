import { getAnnouncement, getPublicAnnouncement, updateAnnouncement } from './announcement.service.js';

export async function getPublicAnnouncementController(req, res) {
  const announcement = await getPublicAnnouncement();
  return res.status(200).json({ success: true, data: { announcement }, message: 'Announcement retrieved successfully.' });
}

export async function getAdminAnnouncementController(req, res) {
  const announcement = await getAnnouncement();
  return res.status(200).json({ success: true, data: { announcement }, message: 'Announcement retrieved successfully.' });
}

export async function updateAnnouncementController(req, res) {
  const result = await updateAnnouncement(req.account.id, req.validatedBody);
  return res.status(200).json({ success: true, data: result, message: 'Announcement updated successfully.' });
}
