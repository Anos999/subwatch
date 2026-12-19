import { Router } from 'express';
import {
  create,
  exportCsv,
  getById,
  history,
  list,
  remove,
  renew,
  update,
} from '../controllers/subscription.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createSubscriptionSchema,
  listSubscriptionsSchema,
  subscriptionIdParamSchema,
  updateSubscriptionSchema,
} from '../validators/subscription.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/export/csv', exportCsv);
router.get('/', validate(listSubscriptionsSchema), list);
router.post('/', validate(createSubscriptionSchema), create);
router.get('/:id', validate(subscriptionIdParamSchema), getById);
router.patch('/:id', validate(updateSubscriptionSchema), update);
router.delete('/:id', validate(subscriptionIdParamSchema), remove);
router.post('/:id/renew', validate(subscriptionIdParamSchema), renew);
router.get('/:id/history', validate(subscriptionIdParamSchema), history);

export default router;
