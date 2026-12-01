const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

// Rutas públicas
router.get('/', serviceController.getAllServices);
router.get('/categories', serviceController.getServiceCategories);
router.get('/popular', serviceController.getPopularServices);
router.get('/veterinarian/:veterinarianId', serviceController.getServicesByVeterinarian);
router.get('/:id', serviceController.getServiceById);

// Rutas protegidas (admin)
router.post('/', requireAdmin, serviceController.createService);
router.put('/:id', requireAdmin, serviceController.updateService);
router.delete('/:id', requireAdmin, serviceController.deleteService);

module.exports = router;