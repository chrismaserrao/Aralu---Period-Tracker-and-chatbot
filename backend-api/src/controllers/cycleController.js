import { z } from 'zod'
import prisma from '../lib/prisma.js'
import { buildPredictions } from '../services/cycleService.js'

// ── Validation schemas ────────────────────────────────────
export const LogCycleSchema = z.object({
  startDate: z.string().refine(d => !isNaN(Date.parse(d)), 'Invalid date'),
  endDate: z.string().refine(d => !isNaN(Date.parse(d)), 'Invalid date').optional(),
  notes: z.string().max(500).optional()
})

export const LogSymptomSchema = z.object({
  date: z.string().refine(d => !isNaN(Date.parse(d)), 'Invalid date'),
  type: z.enum([
    'CRAMPS','BLOATING','HEADACHE','MOOD_SWINGS',
    'FATIGUE','ACNE','BREAST_TENDERNESS','SPOTTING','NAUSEA','BACK_PAIN'
  ]),
  severity: z.number().int().min(1).max(5),
  notes: z.string().max(500).optional()
})

// ── Log a new period ──────────────────────────────────────
export const logCycle = async (req, res, next) => {
  try {
    const { startDate, endDate, notes } = req.body
    const userId = req.userId

    // Validate: start date cannot be in the future
    if (new Date(startDate) > new Date()) {
      return res.status(400).json({ error: 'Start date cannot be in the future' })
    }

    // Validate: end date must be after start date
    if (endDate && new Date(endDate) <= new Date(startDate)) {
      return res.status(400).json({ error: 'End date must be after start date' })
    }

    // Validate: period can't last more than 10 days
    if (endDate) {
      const days = Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24))
      if (days > 10) {
        return res.status(400).json({ error: 'Period length cannot exceed 10 days' })
      }
    }

    const cycle = await prisma.cycle.create({
      data: {
        userId,
        startDate: new Date(startDate),
        endDate: endDate ? new Date(endDate) : null,
        notes
      }
    })

    res.status(201).json({ cycle })
  } catch (err) {
    next(err)
  }
}

// ── Get all cycles for user ───────────────────────────────
export const getCycles = async (req, res, next) => {
  try {
    const cycles = await prisma.cycle.findMany({
      where: { userId: req.userId },
      include: { symptoms: true },
      orderBy: { startDate: 'desc' }
    })
    res.json({ cycles })
  } catch (err) {
    next(err)
  }
}

// ── Update a cycle (add end date, notes) ─────────────────
export const updateCycle = async (req, res, next) => {
  try {
    const { id } = req.params
    const { endDate, notes } = req.body

    const cycle = await prisma.cycle.findFirst({
      where: { id, userId: req.userId }
    })
    if (!cycle) return res.status(404).json({ error: 'Cycle not found' })

    const updated = await prisma.cycle.update({
      where: { id },
      data: {
        endDate: endDate ? new Date(endDate) : undefined,
        notes
      }
    })

    res.json({ cycle: updated })
  } catch (err) {
    next(err)
  }
}

// ── Delete a cycle ────────────────────────────────────────
export const deleteCycle = async (req, res, next) => {
  try {
    const { id } = req.params

    const cycle = await prisma.cycle.findFirst({
      where: { id, userId: req.userId }
    })
    if (!cycle) return res.status(404).json({ error: 'Cycle not found' })

    await prisma.cycle.delete({ where: { id } })
    res.json({ message: 'Cycle deleted' })
  } catch (err) {
    next(err)
  }
}

// ── Get predictions ───────────────────────────────────────
export const getPredictions = async (req, res, next) => {
  try {
    const predictions = await buildPredictions(req.userId)
    res.json(predictions)
  } catch (err) {
    next(err)
  }
}

// ── Log a symptom ─────────────────────────────────────────
export const logSymptom = async (req, res, next) => {
  try {
    const { id: cycleId } = req.params
    const { date, type, severity, notes } = req.body

    const cycle = await prisma.cycle.findFirst({
      where: { id: cycleId, userId: req.userId }
    })
    if (!cycle) return res.status(404).json({ error: 'Cycle not found' })

    const symptom = await prisma.symptom.create({
      data: { cycleId, date: new Date(date), type, severity, notes }
    })

    res.status(201).json({ symptom })
  } catch (err) {
    next(err)
  }
}