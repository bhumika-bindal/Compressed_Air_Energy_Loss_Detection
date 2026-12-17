const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/compressorController');
const { verifyToken } = require('../middleware/auth');

router.get('/', verifyToken, ctrl.listCompressors);
router.get('/:id', verifyToken, ctrl.getCompressorById);
router.post('/', verifyToken, ctrl.createCompressor);
router.put('/:id', verifyToken, ctrl.updateCompressor);
router.delete('/:id', verifyToken, ctrl.deleteCompressor);

module.exports = router;

