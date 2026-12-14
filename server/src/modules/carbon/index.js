// Carbon footprint module — mounted at /api/carbon by server.js (the only line outside this folder).
const express = require('express');
const { verifyToken } = require('../../middleware/authMiddleware');
const { requireActiveSubscription } = require('../../middleware/subscriptionMiddleware');
const c = require('./controller');
const { requireCarbon, requireCompanyAdmin, ownSite, ownInventory, ownActivity } = require('./access');

const router = express.Router();

router.use(verifyToken);
router.get('/status', c.status); // before requireCarbon so the UI can show an upgrade prompt
router.use(requireCarbon);
router.use(requireActiveSubscription); // read-only when the subscription/trial has lapsed

router.param('siteId', ownSite);
router.param('invId', ownInventory);
router.param('actId', ownActivity);

router.get('/factors', c.listFactors);
router.get('/evidence-upload-url', c.evidenceUploadUrl);

router.get('/sites', c.listSites);
router.post('/sites', requireCompanyAdmin, c.createSite);
router.patch('/sites/:siteId', requireCompanyAdmin, c.updateSite);
router.delete('/sites/:siteId', requireCompanyAdmin, c.deleteSite);

router.get('/inventories', c.listInventories);
router.post('/inventories', requireCompanyAdmin, c.createInventory);
router.get('/inventories/:invId', c.getInventory);
router.patch('/inventories/:invId', requireCompanyAdmin, c.updateInventory);
router.delete('/inventories/:invId', requireCompanyAdmin, c.deleteInventory);
router.post('/inventories/:invId/lock', requireCompanyAdmin, c.lockInventory);
router.post('/inventories/:invId/unlock', requireCompanyAdmin, c.unlockInventory);
router.post('/inventories/:invId/recalculate', requireCompanyAdmin, c.recalculate);
router.get('/inventories/:invId/gri305', c.gri305);

router.get('/inventories/:invId/activities', c.listActivities);
router.post('/inventories/:invId/activities', c.createActivity);
router.patch('/activities/:actId', c.updateActivity);
router.delete('/activities/:actId', c.deleteActivity);

module.exports = router;
