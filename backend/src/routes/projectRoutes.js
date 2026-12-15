const express = require('express');
const router = express.Router();
const {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');

// Every project route requires a valid auth cookie. The controller
// additionally scopes every query to req.user (the owner).
router.use(protect);

router.route('/').post(createProject).get(getProjects);
router
  .route('/:id')
  .get(getProjectById)
  .put(updateProject)
  .delete(deleteProject);

module.exports = router;
