import { Router } from 'express'
import authenticate from '../middleware/authenticate.js'

const router = Router()

router.get('/', authenticate, (req, res) => {
  res.json({ message: 'Dashboard coming soon', userId: req.userId })
})

export default router