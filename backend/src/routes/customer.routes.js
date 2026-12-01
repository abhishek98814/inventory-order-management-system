const express = require('express');
const customerController = require('../controllers/customer.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validateId = require('../middleware/validateId');

const router = express.Router();

router.param('id', validateId);
router.use(authenticate, authorize('admin', 'wholesaler')); // customers can never reach this file

router.get('/', customerController.list);
router.get('/:id', customerController.getOne);

module.exports = router;
