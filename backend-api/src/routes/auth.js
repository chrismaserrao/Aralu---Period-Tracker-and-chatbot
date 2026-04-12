import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import validate from '../middleware/validate.js'
import {
  register, login, refresh, logout,
  RegisterSchema, LoginSchema
} from '../controllers/authController.js'

const router = Router()

const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many attempts, try again later' }
})

router.post('/register', authLimit, validate(RegisterSchema), register)
router.post('/login',    authLimit, validate(LoginSchema),    login)
router.post('/refresh',  refresh)
router.post('/logout',   logout)

export default router