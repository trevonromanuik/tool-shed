import { NextApiRequest } from 'next'
import { initializeSocket, NextApiResponseServerIO } from '@/lib/socket'

export default function handler(
  req: NextApiRequest,
  res: NextApiResponseServerIO
) {
  if (req.method === 'GET' || req.method === 'POST') {
    // Initialize Socket.io server
    initializeSocket(req, res)

    res.status(200).json({
      success: true,
      message: 'Socket.io server initialized',
      socketPath: '/api/socket/io',
    })
  } else {
    res.setHeader('Allow', ['GET', 'POST'])
    res.status(405).json({ error: 'Method not allowed' })
  }
}

// Disable body parsing for Socket.io
export const config = {
  api: {
    bodyParser: false,
  },
}
