const Incident = require('../models/Incident');
const mongoose = require('mongoose');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const validSeverities = ['Low', 'Medium', 'High', 'Critical'];
const validStatuses = ['Open', 'Investigating', 'Resolved'];
const requiredText = ['title', 'serviceName', 'description'];

const validateIncidentInput = (body, isPatch = false) => {
  body = body || {};
  for (const field of requiredText) {
    if ((!isPatch || Object.hasOwn(body, field)) && (typeof body[field] !== 'string' || !body[field].trim())) {
      return `${field} is required`;
    }
  }
  if (Object.hasOwn(body, 'severity') && !validSeverities.includes(body.severity)) {
    return 'severity must be Low, Medium, High, or Critical';
  }
  if (Object.hasOwn(body, 'status') && !validStatuses.includes(body.status)) {
    return 'status must be Open, Investigating, or Resolved';
  }
  if (Object.hasOwn(body, 'rootCauseNote') && typeof body.rootCauseNote !== 'string') {
    return 'rootCauseNote must be a string';
  }
  return null;
};

const validateId = (id, res) => {
  if (mongoose.Types.ObjectId.isValid(id)) return true;
  res.status(400).json({ success: false, message: 'Invalid resource identifier' });
  return false;
};

const listIncidents = async (req, res, next) => {
  try {
    const filter = {};
    for (const field of ['status', 'severity']) {
      if (req.query[field]) filter[field] = req.query[field];
    }
    if (req.query.service) filter.serviceName = req.query.service;
    if (req.query.search) {
      const search = new RegExp(escapeRegex(String(req.query.search)), 'i');
      filter.$or = [
        { title: search },
        { serviceName: search },
        { description: search }
      ];
    }

    const data = await Incident.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    return next(error);
  }
};

const getStats = async (_req, res, next) => {
  try {
    const [stats] = await Incident.aggregate([
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                open: { $sum: { $cond: [{ $eq: ['$status', 'Open'] }, 1, 0] } },
                investigating: { $sum: { $cond: [{ $eq: ['$status', 'Investigating'] }, 1, 0] } },
                resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
                criticalActive: {
                  $sum: {
                    $cond: [
                      { $and: [{ $eq: ['$severity', 'Critical'] }, { $ne: ['$status', 'Resolved'] }] },
                      1,
                      0
                    ]
                  }
                }
              }
            }
          ],
          mttr: [
            { $match: { status: 'Resolved', resolvedAt: { $ne: null } } },
            {
              $group: {
                _id: null,
                average: {
                  $avg: {
                    $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 60000]
                  }
                }
              }
            }
          ],
          severity: [
            { $group: { _id: '$severity', count: { $sum: 1 } } }
          ]
        }
      }
    ]);

    const totals = stats.totals[0] || {};
    const bySeverity = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    for (const item of stats.severity) {
      if (Object.hasOwn(bySeverity, item._id)) bySeverity[item._id] = item.count;
    }

    return res.status(200).json({
      success: true,
      data: {
        total: totals.total || 0,
        open: totals.open || 0,
        investigating: totals.investigating || 0,
        resolved: totals.resolved || 0,
        criticalActive: totals.criticalActive || 0,
        mttrMinutes: stats.mttr[0] ? Math.round(stats.mttr[0].average * 10) / 10 : 0,
        bySeverity
      }
    });
  } catch (error) {
    return next(error);
  }
};

const createIncident = async (req, res, next) => {
  try {
    const body = req.body || {};
    const validationError = validateIncidentInput(body);
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    const { title, serviceName, severity, status, description, rootCauseNote } = body;
    const incident = await Incident.create({
      title,
      serviceName,
      severity,
      status,
      description,
      rootCauseNote,
      createdBy: req.user.id,
      ...(status === 'Resolved' ? { resolvedAt: new Date() } : {})
    });
    return res.status(201).json({ success: true, data: incident });
  } catch (error) {
    return next(error);
  }
};

const updateIncident = async (req, res, next) => {
  try {
    if (!validateId(req.params.id, res)) return;
    const body = req.body || {};
    const allowedFields = ['title', 'serviceName', 'severity', 'status', 'description', 'rootCauseNote'];
    const hasAllowedFields = allowedFields.some((field) => Object.hasOwn(body, field));
    if (!hasAllowedFields) {
      return res.status(400).json({ success: false, message: 'At least one incident field must be provided' });
    }
    const validationError = validateIncidentInput(body, true);
    if (validationError) return res.status(400).json({ success: false, message: validationError });

    const incident = await Incident.findById(req.params.id);
    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }

    const previousStatus = incident.status;
    const fields = ['title', 'serviceName', 'severity', 'status', 'description', 'rootCauseNote'];
    for (const field of fields) {
      if (Object.hasOwn(body, field)) incident[field] = body[field];
    }

    if (previousStatus !== 'Resolved' && incident.status === 'Resolved' && !incident.resolvedAt) {
      incident.resolvedAt = new Date();
    } else if (previousStatus === 'Resolved' && ['Open', 'Investigating'].includes(incident.status)) {
      incident.resolvedAt = null;
    }

    await incident.save();
    return res.status(200).json({ success: true, data: incident });
  } catch (error) {
    return next(error);
  }
};

const deleteIncident = async (req, res, next) => {
  try {
    if (!validateId(req.params.id, res)) return;
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) {
      return res.status(404).json({ success: false, message: 'Incident not found' });
    }
    return res.status(200).json({ success: true, message: 'Incident deleted' });
  } catch (error) {
    return next(error);
  }
};

module.exports = { listIncidents, getStats, createIncident, updateIncident, deleteIncident };
