const express = require('express');
const orderController = require('../controllers/order.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const validateId = require('../middleware/validateId');
const { placeOrderSchema, updateStatusSchema } = require('../validators/order.validator');

const router = express.Router();

router.param('id', validateId);
router.use(authenticate);

const customerOnly = authorize('customer');
const staff = authorize('admin', 'wholesaler');

router.post('/', customerOnly, validate(placeOrderSchema), orderController.place);
router.get('/my', customerOnly, orderController.listMine);   
router.get('/', staff, orderController.listAll);
router.get('/:id', orderController.getOne);                  
router.patch('/:id/cancel', orderController.cancel);         
router.patch('/:id/status', staff, validate(updateStatusSchema), orderController.updateStatus);

module.exports = router;