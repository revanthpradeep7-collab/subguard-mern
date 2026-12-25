import { Router } from 'express';
import {
  createSubscription,
  deleteSubscription,
  exportSubscriptionsCsv,
  getSubscription,
  getSummary,
  listSubscriptions,
  renewSubscription,
  updateSubscription,
} from '../controllers/subscriptionController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createSubscriptionSchema,
  listSubscriptionsQuerySchema,
  subscriptionIdSchema,
  updateSubscriptionSchema,
} from '../validators/subscriptionValidators.js';

const router = Router();

router.use(requireAuth);

router.get('/summary', getSummary);
router.get('/export', exportSubscriptionsCsv);
router.get('/', validate(listSubscriptionsQuerySchema), listSubscriptions);
router.post('/', validate(createSubscriptionSchema), createSubscription);
router.get('/:id', validate(subscriptionIdSchema), getSubscription);
router.patch('/:id', validate(updateSubscriptionSchema), updateSubscription);
router.post('/:id/renew', validate(subscriptionIdSchema), renewSubscription);
router.delete('/:id', validate(subscriptionIdSchema), deleteSubscription);

export default router;
