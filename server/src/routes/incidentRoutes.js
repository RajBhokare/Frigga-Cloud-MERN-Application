const express = require('express');
const {
  createIncident,
  deleteIncident,
  getStats,
  listIncidents,
  updateIncident
} = require('../controllers/incidentController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(authMiddleware);
router.get('/', listIncidents);
router.get('/stats', getStats);
router.post('/', createIncident);
router.patch('/:id', updateIncident);
router.delete('/:id', deleteIncident);

module.exports = router;
