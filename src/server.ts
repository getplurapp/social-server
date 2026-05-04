import express, { Request, Response } from 'express'
import dotenv from 'dotenv'
import connectDB from './config/db.config'
import { responseHandler } from './middleware/responseHandler'
import { errorHandler } from './middleware/errorHandler'
import routes from './routes'
import cors from 'cors'
import { corsConfig } from './config/cors.config'
import helmet from 'helmet'
import { helmetConfig } from './config/helmet.config'
import { createHttpLogger } from './logger/httpLogger'
import { extractDeviceId } from './middleware/device'

dotenv.config()

const app = express()
app.set('trust proxy', 1)

// Health check — no middleware, no DB dependency
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok' })
})

// Middleware
app.use(createHttpLogger())
app.use(express.json({ limit: '10kb' }))
app.use(cors(corsConfig))
app.use(helmet(helmetConfig))
app.use(responseHandler)
app.use(extractDeviceId)

// Routes
app.use('/api', routes)

// 404 handler
app.use((_req: Request, res: Response) => {
  return res.notFound('Route not found')
})

// Global Error Handler - MUST COME LAST
app.use(errorHandler)

const PORT = Number(process.env.PORT) || 8080

const startServer = async (): Promise<void> => {
  try {
    await connectDB()
    console.log('DB Connected.')

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server listening on port ${PORT}`)
    })
  } catch (error) {
    console.error('Failed to start server:', error)
    process.exit(1)
  }
}

startServer()
