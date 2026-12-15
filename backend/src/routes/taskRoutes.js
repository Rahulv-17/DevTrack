const express = require('express');
const router = express.Router();
const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');

// Every task route requires a valid auth cookie. The controller
// additionally scopes every query to req.user and verifies project
// ownership before creating or reassigning tasks.
router.use(protect);

router.route('/').post(createTask).get(getTasks);
router
  .route('/:id')
  .get(getTaskById)
  .put(updateTask)
  .delete(deleteTask);

// Kanban board: change only the status
router.patch('/:id/status', updateTaskStatus);

module.exports = router;
