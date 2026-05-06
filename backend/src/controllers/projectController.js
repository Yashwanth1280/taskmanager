const { validationResult } = require('express-validator');
const { Project, ProjectMember, User, Task } = require('../models');
const { Op } = require('sequelize');

// Helper: check if user is admin of a project
const isAdmin = async (projectId, userId) => {
  const membership = await ProjectMember.findOne({ where: { projectId, userId, role: 'admin' } });
  return !!membership;
};

exports.createProject = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

  const { name, description } = req.body;
  try {
    const project = await Project.create({ name, description });
    // Creator becomes admin
    await ProjectMember.create({ projectId: project.id, userId: req.user.id, role: 'admin' });
    res.status(201).json(project);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getProjects = async (req, res) => {
  try {
    const memberships = await ProjectMember.findAll({
      where: { userId: req.user.id },
      include: [{
        model: Project,
        include: [{
          model: User,
          through: { attributes: ['role'] },
          as: 'members',
          attributes: ['id', 'name', 'email']
        }]
      }]
    });
    const projects = memberships.map(m => ({
      ...m.Project.toJSON(),
      myRole: m.role
    }));
    res.json(projects);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.getProject = async (req, res) => {
  try {
    const membership = await ProjectMember.findOne({
      where: { projectId: req.params.id, userId: req.user.id }
    });
    if (!membership) return res.status(403).json({ message: 'Access denied' });

    const project = await Project.findByPk(req.params.id, {
      include: [{
        model: User,
        as: 'members',
        attributes: ['id', 'name', 'email'],
        through: { attributes: ['role'] }
      }]
    });
    if (!project) return res.status(404).json({ message: 'Project not found' });

    res.json({ ...project.toJSON(), myRole: membership.role });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.updateProject = async (req, res) => {
  try {
    if (!await isAdmin(req.params.id, req.user.id))
      return res.status(403).json({ message: 'Admin access required' });

    const project = await Project.findByPk(req.params.id);
    if (!project) return res.status(404).json({ message: 'Project not found' });

    await project.update(req.body);
    res.json(project);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.addMember = async (req, res) => {
  try {
    if (!await isAdmin(req.params.id, req.user.id))
      return res.status(403).json({ message: 'Admin access required' });

    const { email, role = 'member' } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(404).json({ message: 'User not found' });

    const existing = await ProjectMember.findOne({
      where: { projectId: req.params.id, userId: user.id }
    });
    if (existing) return res.status(400).json({ message: 'User already a member' });

    await ProjectMember.create({ projectId: req.params.id, userId: user.id, role });
    res.status(201).json({ message: 'Member added', user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

exports.removeMember = async (req, res) => {
  try {
    if (!await isAdmin(req.params.id, req.user.id))
      return res.status(403).json({ message: 'Admin access required' });

    const { userId } = req.params;
    if (userId === req.user.id) return res.status(400).json({ message: 'Cannot remove yourself' });

    const deleted = await ProjectMember.destroy({
      where: { projectId: req.params.id, userId }
    });
    if (!deleted) return res.status(404).json({ message: 'Member not found' });
    res.json({ message: 'Member removed' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
