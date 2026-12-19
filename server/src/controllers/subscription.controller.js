import { asyncHandler } from '../middleware/asyncHandler.js';
import {
  createSubscription,
  deleteSubscription,
  exportActiveSubscriptionsCsv,
  getSubscriptionById,
  getSubscriptionHistory,
  listSubscriptions,
  markSubscriptionRenewed,
  updateSubscription,
} from '../services/subscription.service.js';

export const list = asyncHandler(async (req, res) => {
  const result = await listSubscriptions(req.user.id, req.query);
  res.status(200).json({
    success: true,
    ...result,
  });
});

export const create = asyncHandler(async (req, res) => {
  const item = await createSubscription(req.user.id, req.body);
  res.status(201).json({
    success: true,
    data: item,
  });
});

export const getById = asyncHandler(async (req, res) => {
  const item = await getSubscriptionById(req.user.id, req.params.id);
  res.status(200).json({
    success: true,
    data: item,
  });
});

export const update = asyncHandler(async (req, res) => {
  const item = await updateSubscription(req.user.id, req.params.id, req.body);
  res.status(200).json({
    success: true,
    data: item,
  });
});

export const remove = asyncHandler(async (req, res) => {
  await deleteSubscription(req.user.id, req.params.id);
  res.status(204).send();
});

export const renew = asyncHandler(async (req, res) => {
  const result = await markSubscriptionRenewed(req.user.id, req.params.id);
  res.status(200).json({
    success: true,
    data: result,
  });
});

export const history = asyncHandler(async (req, res) => {
  const logs = await getSubscriptionHistory(req.user.id, req.params.id);
  res.status(200).json({
    success: true,
    data: logs,
  });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const csv = await exportActiveSubscriptionsCsv(req.user.id);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="subwatch-subscriptions.csv"');
  res.status(200).send(csv);
});
