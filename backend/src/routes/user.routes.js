const express = require('express');
const userController = require('../controllers/user.controller');
const authenticate = require('../middleware/authenticate');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const validateId = require('../middleware/validateId');
const { createUserSchema, updateRoleSchema } = require('../validators/user.validator');

const router = express.Router();

router.param('id', validateId);
router.use(authenticate, authorize('admin'));

router.get('/', userController.list);
router.post('/', validate(createUserSchema), userController.create);
router.patch('/:id/role', validate(updateRoleSchema), userController.updateRole);

module.exports = router;
