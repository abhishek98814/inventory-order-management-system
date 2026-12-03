// const express = require('express');
// const adminController = require('../controllers/admin.controller');
// const authenticate = require('../middleware/authenticate');
// const authorize = require('../middleware/authorize');

// const router = express.Router();

// router.use(authenticate, authorize('admin')); 
// router.get('/stats', adminController.stats);

// module.exports = router;



const express = require('express');
const adminController = require('../controllers/admin.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validateId = require('../middleware/validateId');

const router = express.Router();

router.param('id', validateId);
router.use(authenticate, authorize('admin'));

router.get('/stats', adminController.stats);

router.get('/users', adminController.listUsers);
router.post('/users', adminController.createUser);
router.patch('/users/:id/role', adminController.updateRole);
router.patch('/users/:id/status', adminController.updateStatus);

router.get('/products', adminController.listProducts);
router.patch('/products/:id/active', adminController.setProductActive);

module.exports = router;