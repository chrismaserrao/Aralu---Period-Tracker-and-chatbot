import { Router } from 'express'
import authenticate from '../middleware/authenticate.js'
import validate from '../middleware/validate.js'
import {
  logCycle, getCycles, updateCycle,
  deleteCycle, getPredictions, logSymptom,
  LogCycleSchema, LogSymptomSchema
} from '../controllers/cycleController.js'

const router = Router()

// All cycle routes require login
router.use(authenticate)

router.post('/',              validate(LogCycleSchema), logCycle)
router.get('/',               getCycles)
router.patch('/:id',          updateCycle)
router.delete('/:id',         deleteCycle)
router.get('/predictions',    getPredictions)
router.post('/:id/symptoms',  validate(LogSymptomSchema), logSymptom)

export default router