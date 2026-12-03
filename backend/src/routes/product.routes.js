const express = require('express');
const productController = require('../controllers/product.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const validateId = require('../middleware/validateId');
const { uploadImage } = require('../middleware/upload');
// const { createProductSchema, stockAdjustSchema } = require('../validators/product.validator');
const { createProductSchema, updateProductSchema, stockAdjustSchema } = require('../validators/product.validator');

const router = express.Router();

router.param('id', validateId);
router.param('imageId', validateId);
router.use(authenticate); 

const staff = authorize('admin', 'wholesaler');

router.get('/', productController.list);
router.get('/:id', productController.getOne);

// router.post('/', staff, validate(createProductSchema), productController.create);
// router.put('/:id', staff, validate(createProductSchema), productController.update);
// router.put('/:id', staff, validate(updateProductSchema), productController.update);
router.post('/', staff, validate(createProductSchema), productController.create);
router.put('/:id', staff, validate(updateProductSchema), productController.update);
router.delete('/:id', staff, productController.remove);

router.patch('/:id/stock', staff, validate(stockAdjustSchema), productController.adjustStock);
router.get('/:id/stock-history', staff, productController.stockHistory);

router.post('/:id/images', staff, uploadImage, productController.addImage);
router.patch('/:id/images/:imageId/primary', staff, productController.setPrimaryImage);
router.delete('/:id/images/:imageId', staff, productController.removeImage);

module.exports = router;