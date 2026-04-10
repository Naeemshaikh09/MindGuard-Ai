const express = require('express');
const router = express.Router();

const forumController = require('../controllers/forumController');
const { protect } = require('../middleware/authMiddleware');

router.get('/ping', (req, res) => {
  res.json({
    success: true,
    message: 'Forum route working',
  });
});

router.post('/create', protect, forumController.createPost);
router.get('/posts', protect, forumController.getPosts);
router.get('/search', protect, forumController.searchPosts);
router.post('/like/:postId', protect, forumController.likePost);
router.post('/comment/:postId', protect, forumController.addComment);
router.post('/report/:postId', protect, forumController.reportPost);

module.exports = router;