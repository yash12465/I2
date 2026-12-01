import { NextRequest, NextResponse } from 'next/server'
import { InterviewSetuService } from '@/lib/services/interviewsetu-service'
import { requireRole } from '@/lib/supabase/authorization'
import { createClient } from '@/lib/supabase/server'

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

export async function GET() {
  const auth = await requireRole(['candidate'])
  if (!auth.ok) return auth.response

  const supabase = await createClient()
  const { data: profile, error } = await supabase
    .from('users')
    .select('candidate_profile')
    .eq('id', auth.actor.id)
    .maybeSingle()

  if (error) {
    console.error('Unable to load saved question IDs.', error.code)
    return NextResponse.json(
      { success: false, error: 'Unable to load saved questions.' },
      { status: 503 },
    )
  }
  if (!profile) {
    return NextResponse.json(
      { success: false, error: 'Candidate profile is unavailable.' },
      { status: 403 },
    )
  }

  const candidateProfile = profile.candidate_profile
  const ids = candidateProfile?.savedQuestionIds
  const availableIds = new Set(InterviewSetuService.getQuestions().map((question) => question.id))
  const savedQuestionIds = isStringArray(ids) ? ids.filter((id) => availableIds.has(id)) : []

  return NextResponse.json({ success: true, data: savedQuestionIds })
}

export async function PUT(req: NextRequest) {
  const auth = await requireRole(['candidate'])
  if (!auth.ok) return auth.response

  const body: unknown = await req.json().catch(() => null)
  if (
    !body ||
    typeof body !== 'object' ||
    !('savedQuestionIds' in body) ||
    !isStringArray(body.savedQuestionIds) ||
    body.savedQuestionIds.length > 250
  ) {
    return NextResponse.json(
      { success: false, error: 'Provide up to 250 saved question IDs.' },
      { status: 400 },
    )
  }

  const savedQuestionIds = [...new Set(body.savedQuestionIds)]
  const availableIds = new Set(InterviewSetuService.getQuestions().map((question) => question.id))
  if (savedQuestionIds.some((id) => !availableIds.has(id))) {
    return NextResponse.json(
      { success: false, error: 'One or more question IDs are invalid.' },
      { status: 400 },
    )
  }

  const supabase = await createClient()
  const { data: profile, error: readError } = await supabase
    .from('users')
    .select('candidate_profile')
    .eq('id', auth.actor.id)
    .maybeSingle()

  if (readError) {
    console.error('Unable to read candidate profile for saved questions.', readError.code)
    return NextResponse.json(
      { success: false, error: 'Unable to save questions. Please try again.' },
      { status: 503 },
    )
  }
  if (!profile) {
    return NextResponse.json(
      { success: false, error: 'Candidate profile is unavailable.' },
      { status: 403 },
    )
  }

  const candidateProfile =
    profile.candidate_profile &&
    typeof profile.candidate_profile === 'object' &&
    !Array.isArray(profile.candidate_profile)
      ? profile.candidate_profile
      : {}
  const { data: updatedProfile, error: updateError } = await supabase
    .from('users')
    .update({
      candidate_profile: { ...candidateProfile, savedQuestionIds },
    })
    .eq('id', auth.actor.id)
    .select('id')
    .maybeSingle()

  if (updateError) {
    console.error('Unable to persist saved question IDs.', updateError.code)
    return NextResponse.json(
      { success: false, error: 'Unable to save questions. Please try again.' },
      { status: 503 },
    )
  }
  if (!updatedProfile) {
    return NextResponse.json(
      { success: false, error: 'Candidate profile could not be updated.' },
      { status: 403 },
    )
  }

  return NextResponse.json({ success: true, data: savedQuestionIds })
}
