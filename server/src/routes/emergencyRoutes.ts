import { Router } from 'express';
import { z } from 'zod';
import { findEmergencyAlternatives } from '../services/emergencyEngine.js';

export const emergencyRoutes = Router();

const emergencySchema = z.object({
  originCode: z.string().min(2).max(6),
  destinationCode: z.string().min(2).max(6),
  originalTrainNumber: z.string().max(10).optional(),
  travelDate: z.string().optional(),
  minTransferMinutes: z.number().min(20).max(240).optional(),
});

emergencyRoutes.post('/alternatives', async (req, res) => {
  const parsed = emergencySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid emergency search input', details: parsed.error.flatten() });
    return;
  }

  const result = await findEmergencyAlternatives(parsed.data);
  if (!result.origin || !result.destination) {
    res.status(404).json({
      error: 'Origin or destination station code not recognised in demo dataset.',
    });
    return;
  }

  res.json(result);
});
