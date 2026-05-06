const { validationResult } = require('express-validator');
const { Task, ProjectMember, User } = require('../models');
const { Op } = require('sequelize');

const getMembership = (projectId, userId) =>
  ProjectMember.findOne({ where: { projectId, userId } });

exports.createTask = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { projectId } = req.params;
  try {
    const membership = await getMembership(projectId, req.user.id);
    if (!membership) return res.status(403).json({ message: 'Access denied' });
    if (membership.role !== 'admin') return res.status(403).json({ message: 'Only admins can create tasks' });

    const { title, description, dueDate, priority, assigneeId } = req.body;

    if (assigneeId) {
      const assigneeMembership = await getMembership(projectId, assigneeId);
      if (!assigneeMembership) return res.status(400).json({ message: 'Assignee is not a project member' });
    }

    const task = await Task.create({
      title, description, dueDate, priority,
      projectId,
      assigneeId: assigneeId || null,
      creatorId: req.user.id
    });

    const fullTask = await Task.findByPk(task.id, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'creator', attributes: ['id', 'name', 'email'] }
      ]
    });
    res.status(201).json(fullTask);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getTasks = async (req, res) => {
  const { projectId } = req.params;
  try {
    const membership = await getMembership(projectId, req.user.id);
    if (!membership) return res.status(403).json({ message: 'Access denied' });

    const where = { projectId };
    // Members only see their own tasks
    if (membership.role === 'member') where.assigneeId = req.user.id;

    const tasks = await Task.findAll({
      where,
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'creator', attributes: ['id', 'name', 'email'] }
      ],
      order: [['createdAt', 'DESC']]
    });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateTask = async (req, res) => {
  const { projectId, taskId } = req.params;
  try {
    const membership = await getMembership(projectId, req.user.id);
    if (!membership) return res.status(403).json({ message: 'Access denied' });

    const task = await Task.findOne({ where: { id: taskId, projectId } });
    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Members can only update status of their own tasks
    if (membership.role === 'member') {
      if (task.assigneeId !== req.user.id) return res.status(403).json({ message: 'Access denied' });
      const allowed = { status: req.body.status };
      await task.update(allowed);
    } else {
      await task.update(req.body);
    }

    const updated = await Task.findByPk(task.id, {
      include: [
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email'] },
        { model: User, as: 'creator', attributes: ['id', 'name', 'email'] }
      ]
    });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.deleteTask = async (req, res) => {
  const { projectId, taskId } = req.params;
  try {
    const membership = await getMembership(projectId, req.user.id);
    if (!membership || membership.role !== 'admin')
      return res.status(403).json({ message: 'Admin access required' });

    const deleted = await Task.destroy({ where: { id: taskId, projectId } });
    if (!deleted) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
