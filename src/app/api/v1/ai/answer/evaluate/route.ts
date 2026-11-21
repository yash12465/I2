import { NextRequest, NextResponse } from 'next/server'

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:40051'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const target = `${BACKEND_URL}/api/v1/ai/answer/evaluate`
    const res = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: body.userId || 'usr-cand-1',
        question: body.question || body.questionText,
        candidateAnswer: body.candidateAnswer || body.answerText,
        expectedPoints: body.expectedPoints,
      }),
    })
    const data = await res.json()
    return NextResponse.json(data, { status: res.status })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
