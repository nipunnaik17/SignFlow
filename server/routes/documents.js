const router = require('express').Router();
const c = require('../controllers/documentController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(protect);

router.get('/stats', c.getStats); // must stay above '/:id'
router.route('/').get(c.listDocuments).post(upload, c.createDocument);
router.route('/:id').get(c.getDocument).put(upload, c.updateDocument).delete(c.deleteDocument);
router.get('/:id/file', c.getFile);
router.get('/:id/history', c.getHistory);
router.patch('/:id/submit', c.submitDocument);
router.patch('/:id/approve', authorize('manager'), c.approveDocument);
router.patch('/:id/reject', authorize('manager'), c.rejectDocument);

module.exports = router;
