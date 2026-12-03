const express = require('express');
const cartController = require('../controllers/cart.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');

const router = express.Router();

router.use(authenticate, authorize('customer'));

router.get('/', cartController.get);
router.delete('/', cartController.clear);
router.post('/items', cartController.add);
router.patch('/items/:productId', cartController.setQuantity);
router.delete('/items/:productId', cartController.remove);

module.exports = router;