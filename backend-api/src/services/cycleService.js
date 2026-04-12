import prisma from '../lib/prisma.js'

// ── Helpers ───────────────────────────────────────────────
const daysBetween = (dateA, dateB) => {
  const msPerDay = 1000 * 60 * 60 * 24
  return Math.round(Math.abs(new Date(dateA) - new Date(dateB)) / msPerDay)
}

const addDays = (date, days) => {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

const subDays = (date, days) => addDays(date, -days)

// ── Average cycle length from last 6 cycles ───────────────
export const getAvgCycleLength = (cycles) => {
  if (cycles.length < 2) return 28

  const lengths = []
  for (let i = 0; i < cycles.length - 1; i++) {
    const len = daysBetween(cycles[i].startDate, cycles[i + 1].startDate)
    if (len >= 21 && len <= 35) lengths.push(len)
  }

  if (lengths.length === 0) return 28
  return Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length)
}

// ── Average period length ─────────────────────────────────
export const getAvgPeriodLength = (cycles) => {
  const withEnd = cycles.filter(c => c.endDate)
  if (withEnd.length === 0) return 5

  const lengths = withEnd.map(c => daysBetween(c.startDate, c.endDate))
  return Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length)
}

// ── Build predictions for a user ─────────────────────────
export const buildPredictions = async (userId) => {
  const cycles = await prisma.cycle.findMany({
    where: { userId },
    orderBy: { startDate: 'desc' },
    take: 6
  })

  if (cycles.length === 0) {
    return { hasCycles: false, message: 'Log your first period to see predictions' }
  }

  const avgCycleLength = getAvgCycleLength(cycles)
  const avgPeriodLength = getAvgPeriodLength(cycles)
  const lastCycleStart = new Date(cycles[0].startDate)

  const nextPeriodStart = addDays(lastCycleStart, avgCycleLength)
  const nextPeriodEnd   = addDays(nextPeriodStart, avgPeriodLength)
  const ovulationDay    = subDays(nextPeriodStart, 14)
  const fertileStart    = subDays(ovulationDay, 5)
  const fertileEnd      = addDays(ovulationDay, 1)
  const pmsStart        = subDays(nextPeriodStart, 7)

  const today = new Date()
  const daysUntilPeriod = Math.round((nextPeriodStart - today) / (1000 * 60 * 60 * 24))

  // Current phase
  let currentPhase = 'luteal'
  if (today >= new Date(cycles[0].startDate) && (!cycles[0].endDate || today <= new Date(cycles[0].endDate))) {
    currentPhase = 'menstrual'
  } else if (today >= fertileStart && today <= fertileEnd) {
    currentPhase = 'fertile'
  } else if (today >= pmsStart && today < nextPeriodStart) {
    currentPhase = 'pms'
  } else if (today > (cycles[0].endDate ? new Date(cycles[0].endDate) : addDays(lastCycleStart, 5)) && today < fertileStart) {
    currentPhase = 'follicular'
  }

  return {
    hasCycles: true,
    dataQuality: cycles.length < 3 ? 'low' : 'good',
    dataQualityMessage: cycles.length < 3 ? 'Predictions improve after 3 cycles logged' : null,
    avgCycleLength,
    avgPeriodLength,
    currentPhase,
    daysUntilPeriod,
    nextPeriodStart,
    nextPeriodEnd,
    ovulationDay,
    fertileWindow: { start: fertileStart, end: fertileEnd },
    pmsStart
  }
}