const fs = require('fs');
const path = require('path');
const Document = require('../models/Document');
const History = require('../models/ApprovalHistory');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const log = (doc, user, action, comment = '') =>
  History.create({ document: doc._id, actionBy: user._id, action, comment });

const removeFile = (file) => file && fs.unlink(file, () => {});
const withPeople = (q) => q.populate('uploadedBy', 'name email').populate('currentApprover', 'name email');
const same = (a, b) => String(a?._id || a) === String(b?._id || b);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Owner sees everything of theirs; an approver only sees documents that were submitted to them.
const visibleTo = (user) => ({
  $or: [{ uploadedBy: user._id }, { currentApprover: user._id, status: { $ne: 'draft' } }],
});

async function loadAccessible(id, user) {
  const doc = await withPeople(Document.findById(id));
  if (!doc) throw new AppError('Document not found', 404);
  const owner = same(doc.uploadedBy, user._id);
  const approver = same(doc.currentApprover, user._id) && doc.status !== 'draft';
  if (!owner && !approver) throw new AppError('You do not have access to this document', 403);
  return doc;
}

async function checkApprover(approverId, user) {
  if (!approverId) throw new AppError('Please choose an approver');
  const approver = await User.findById(approverId);
  if (!approver || approver.role !== 'manager') throw new AppError('Approver must be a manager');
  if (same(approver._id, user._id)) throw new AppError('You cannot choose yourself as the approver');
  return approver;
}

exports.createDocument = asyncHandler(async (req, res) => {
  try {
    if (!req.file) throw new AppError('Please attach a PDF file');
    const { title, description, approverId } = req.body;
    if (!title || !title.trim()) throw new AppError('Title is required');
    const approver = await checkApprover(approverId, req.user);

    const submit = req.body.submit === 'true';
    const doc = await Document.create({
      title,
      description,
      filePath: req.file.path,
      originalName: req.file.originalname,
      uploadedBy: req.user._id,
      currentApprover: approver._id,
      status: submit ? 'pending' : 'draft',
    });
    await log(doc, req.user, 'created');
    if (submit) await log(doc, req.user, 'submitted');
    res.status(201).json({ document: await withPeople(Document.findById(doc._id)) });
  } catch (err) {
    if (req.file) removeFile(req.file.path);
    throw err;
  }
});

exports.listDocuments = asyncHandler(async (req, res) => {
  const { q, status, from, to, assigned } = req.query;
  const filters = [visibleTo(req.user)];

  if (assigned === 'true') filters.push({ currentApprover: req.user._id, status: 'pending' });
  if (q) filters.push({ title: { $regex: escapeRegex(q), $options: 'i' } });
  if (status) {
    if (!['draft', 'pending', 'approved', 'rejected'].includes(status)) throw new AppError('Invalid status filter');
    filters.push({ status });
  }
  if (from || to) {
    const range = {};
    if (from) range.$gte = new Date(from);
    if (to) range.$lte = new Date(`${to}T23:59:59.999Z`);
    if ((from && isNaN(range.$gte)) || (to && isNaN(range.$lte))) throw new AppError('Invalid date filter');
    filters.push({ createdAt: range });
  }

  const documents = await withPeople(Document.find({ $and: filters }).sort({ createdAt: -1 }));
  res.json({ documents });
});

exports.getStats = asyncHandler(async (req, res) => {
  const rows = await Document.aggregate([{ $match: visibleTo(req.user) }, { $group: { _id: '$status', n: { $sum: 1 } } }]);
  const stats = { draft: 0, pending: 0, approved: 0, rejected: 0 };
  rows.forEach((r) => (stats[r._id] = r.n));
  stats.total = Object.values(stats).reduce((a, b) => a + b, 0);
  stats.awaitingMyApproval = await Document.countDocuments({ currentApprover: req.user._id, status: 'pending' });
  res.json({ stats });
});

exports.getDocument = asyncHandler(async (req, res) => {
  res.json({ document: await loadAccessible(req.params.id, req.user) });
});

exports.getFile = asyncHandler(async (req, res) => {
  const doc = await loadAccessible(req.params.id, req.user);
  if (!fs.existsSync(doc.filePath)) throw new AppError('File is missing on the server', 404);
  res.type('application/pdf').sendFile(path.resolve(doc.filePath));
});

exports.updateDocument = asyncHandler(async (req, res) => {
  try {
    const doc = await loadAccessible(req.params.id, req.user);
    if (!same(doc.uploadedBy, req.user._id)) throw new AppError('Only the owner can edit this document', 403);
    if (doc.status !== 'draft') throw new AppError('Only drafts can be edited', 400);

    const { title, description, approverId } = req.body;
    if (title !== undefined) {
      if (!title.trim()) throw new AppError('Title is required');
      doc.title = title;
    }
    if (description !== undefined) doc.description = description;
    if (approverId) doc.currentApprover = (await checkApprover(approverId, req.user))._id;
    if (req.file) {
      removeFile(doc.filePath);
      doc.filePath = req.file.path;
      doc.originalName = req.file.originalname;
    }
    await doc.save();
    await log(doc, req.user, 'updated');
    res.json({ document: await withPeople(Document.findById(doc._id)) });
  } catch (err) {
    if (req.file) removeFile(req.file.path);
    throw err;
  }
});

exports.deleteDocument = asyncHandler(async (req, res) => {
  const doc = await loadAccessible(req.params.id, req.user);
  if (!same(doc.uploadedBy, req.user._id)) throw new AppError('Only the owner can delete this document', 403);
  if (doc.status !== 'draft') throw new AppError('Only drafts can be deleted', 400);
  removeFile(doc.filePath);
  await History.deleteMany({ document: doc._id });
  await doc.deleteOne();
  res.json({ message: 'Draft deleted' });
});

exports.submitDocument = asyncHandler(async (req, res) => {
  const doc = await loadAccessible(req.params.id, req.user);
  if (!same(doc.uploadedBy, req.user._id)) throw new AppError('Only the owner can submit this document', 403);
  if (doc.status !== 'draft') throw new AppError('Only drafts can be submitted', 400);
  doc.status = 'pending';
  await doc.save();
  await log(doc, req.user, 'submitted');
  res.json({ document: doc });
});

// Shared by approve and reject. All permission rules are enforced here, not in the UI.
const decide = (action, status) =>
  asyncHandler(async (req, res) => {
    const doc = await loadAccessible(req.params.id, req.user);
    if (same(doc.uploadedBy, req.user._id)) throw new AppError('You cannot review your own document', 403);
    if (!same(doc.currentApprover, req.user._id)) throw new AppError('This document is assigned to another approver', 403);
    if (doc.status !== 'pending') throw new AppError(`Document is already ${doc.status}`, 400);

    const comment = (req.body.comment || '').trim();
    if (action === 'rejected' && !comment) throw new AppError('A comment is required when rejecting');

    doc.status = status;
    await doc.save();
    await log(doc, req.user, action, comment);
    res.json({ document: doc });
  });

exports.approveDocument = decide('approved', 'approved');
exports.rejectDocument = decide('rejected', 'rejected');

exports.getHistory = asyncHandler(async (req, res) => {
  const doc = await loadAccessible(req.params.id, req.user);
  const history = await History.find({ document: doc._id }).populate('actionBy', 'name role').sort({ timestamp: 1 });
  res.json({ history });
});
