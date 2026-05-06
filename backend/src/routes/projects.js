const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const projectController = require('../controllers/projectController');
const taskController = require('../controllers/taskController');
const dashboardController = require('../controllers/dashboardController');
const auth = require('../middleware/auth');

router.use(auth);

router.post('/', [
  body('name').trim().isLength({ min: 2 }).withMessage('Project name required')
], projectController.createProject);

router.get('/', projectController.getProjects);
router.get('/:id', projectController.getProject);
router.put('/:id', projectController.updateProject);

router.post('/:id/members', [
  body('email').isEmail().normalizeEmail()
], projectController.addMember);

router.delete('/:id/members/:userId', projectController.removeMember);

// Tasks nested under projects
router.post('/:projectId/tasks', [
  body('title').trim().isLength({ min: 2 }).withMessage('Task title required'),
  body('priority').optional().isIn(['low', 'medium', 'high'])
], taskController.createTask);

router.get('/:projectId/tasks', taskController.getTasks);
router.put('/:projectId/tasks/:taskId', taskController.updateTask);
router.delete('/:projectId/tasks/:taskId', taskController.deleteTask);

// Dashboard
router.get('/:projectId/dashboard', dashboardController.getDashboard);

module.exports = router;
