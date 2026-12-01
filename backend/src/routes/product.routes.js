const express = require('express');
const productController = require('../controllers/product.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const validateId = require('../middleware/validateId');
const { createProductSchema, stockAdjustSchema } = require('../validators/product.validator');

const router = express.Router();

router.param('id', validateId);
router.use(authenticate); 

const staff = authorize('admin', 'wholesaler');

router.get('/', productController.list);
router.get('/:id', productController.getOne);

router.post('/', staff, validate(createProductSchema), productController.create);
router.put('/:id', staff, validate(createProductSchema), productController.update);
router.patch('/:id/stock', staff, validate(stockAdjustSchema), productController.adjustStock);
router.delete('/:id', staff, productController.remove);
router.get('/:id/stock-history', staff, productController.stockHistory);

module.exports = router;
