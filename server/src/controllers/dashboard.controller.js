import { asyncHandler } from '../middleware/asyncHandler.js';
import { getDashboardSummary } from '../services/dashboard.service.js';

export const getSummary = asyncHandler(async (req, res) => {
  const summary = await getDashboardSummary(req.user.id);
  res.status(200).json({
    success: true,
    data: summary,
  });
});
