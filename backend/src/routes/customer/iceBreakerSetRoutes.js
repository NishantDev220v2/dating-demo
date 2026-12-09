const express = require('express');
const router = express.Router();
const { getIceBreakerSets, getRandomIceBreakerSet, submitIceBreakerResponse, dismissIceBreaker } = require('../../controllers/customer/iceBreakerSetController');

router.get('/', getIceBreakerSets);
router.get('/random', getRandomIceBreakerSet);
router.post('/play', submitIceBreakerResponse);
router.patch('/dismiss', dismissIceBreaker);


module.exports = router;