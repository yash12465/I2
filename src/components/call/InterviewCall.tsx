'use client'

import { Mic, MicOff, Monitor, PhoneOff, Video, VideoOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { shouldUseLocalDemoSignaling, signalUrl } from '@/lib/api'

type Role = 'candidate' | 'interviewer'

type SignalMessage = {
  type: string
  sdp?: string
  candidate?: RTCIceCandidateInit
  youAreOfferer?: boolean
  error?: string
  peers?: number
  from?: string
  to?: string
  role?: Role
  roomId?: string
}

export function InterviewCall({
  roomId,
  name,
  role,
  onLeave,
  joinAllowed = true,
  joinBlockedReason,
  joinToken,
  userId,
}: {
  roomId: string
  name: string
  role: Role
  onLeave?: () => void
  /** Server-checked gate: only confirmed/in_progress within join window. */
  joinAllowed?: boolean
  joinBlockedReason?: string
  joinToken?: string
  userId?: string
}) {
  const localVideo = useRef<HTMLVideoElement>(null)
  const remoteVideo = useRef<HTMLVideoElement>(null)
  const localStream = useRef<MediaStream | null>(null)
  const cameraTrack = useRef<MediaStreamTrack | null>(null)
  const peer = useRef<RTCPeerConnection | null>(null)
  const socket = useRef<WebSocket | null>(null)
  const localChannel = useRef<BroadcastChannel | null>(null)
  const localPeerId = useRef('')
  const remotePeerId = useRef('')
  const localJoinTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const pendingIce = useRef<RTCIceCandidateInit[]>([])
  const remoteReady = useRef(false)
  const offerStarted = useRef(false)
  const cleanup = useRef<() => void>(() => {})
  const localDemoSignaling = shouldUseLocalDemoSignaling()

  const [joined, setJoined] = useState(false)
  const [status, setStatus] = useState('Ready to join')
  const [error, setError] = useState('')
  const [usingLocalDemo, setUsingLocalDemo] = useState(false)
  const [micOn, setMicOn] = useState(true)
  const [cameraOn, setCameraOn] = useState(true)
  const [sharing, setSharing] = useState(false)
  const [recording, setRecording] = useState(false)
  const [downloadUrl, setDownloadUrl] = useState('')

  useEffect(() => {
    return () => cleanup.current()
  }, [])

  function hangUp() {
    if (recorder.current?.state === 'recording') recorder.current.stop()
    if (localJoinTimer.current) clearInterval(localJoinTimer.current)
    if (localChannel.current && localPeerId.current) {
      localChannel.current.postMessage({
        type: 'peer-left',
        roomId,
        from: localPeerId.current,
        to: remotePeerId.current || undefined,
      })
    }
    socket.current?.close()
    localChannel.current?.close()
    peer.current?.close()
    const tracks = localStream.current?.getTracks() ?? []
    for (const track of tracks) track.stop()
    socket.current = null
    localChannel.current = null
    peer.current = null
    localStream.current = null
    remotePeerId.current = ''
    offerStarted.current = false
  }
  cleanup.current = hangUp

  function attachRemote(stream: MediaStream) {
    if (remoteVideo.current) remoteVideo.current.srcObject = stream
  }

  function sendSignal(message: SignalMessage) {
    if (socket.current?.readyState === WebSocket.OPEN) {
      socket.current.send(JSON.stringify(message))
      return
    }

    if (localChannel.current) {
      localChannel.current.postMessage({
        ...message,
        from: localPeerId.current,
        to: remotePeerId.current || undefined,
        roomId,
      })
    }
  }

  async function flushIce(connection: RTCPeerConnection) {
    remoteReady.current = true
    const queued = pendingIce.current.splice(0)
    for (const candidate of queued) {
      await connection.addIceCandidate(candidate)
    }
  }

  function openPeer(stream: MediaStream) {
    const connection = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
    })
    peer.current = connection
    remoteReady.current = false
    pendingIce.current = []
    for (const track of stream.getTracks()) connection.addTrack(track, stream)

    connection.ontrack = (event) => {
      const [streamFromPeer] = event.streams
      if (streamFromPeer) attachRemote(streamFromPeer)
    }
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === 'connected') setStatus('Connected')
      if (connection.connectionState === 'failed') setStatus('Could not reach the other person')
      if (connection.connectionState === 'disconnected') setStatus('Reconnecting')
    }
    connection.onicecandidate = (event) => {
      if (!event.candidate) return
      sendSignal({ type: 'ice', candidate: event.candidate.toJSON() })
    }
    return connection
  }

  async function handleSignal(message: SignalMessage, connection: RTCPeerConnection) {
    if (message.type === 'peer-joined' && message.youAreOfferer) {
      if (offerStarted.current) return
      offerStarted.current = true
      setStatus('Calling')
      const offer = await connection.createOffer()
      await connection.setLocalDescription(offer)
      sendSignal({ type: 'offer', sdp: offer.sdp })
      return
    }
    if (message.type === 'offer' && message.sdp) {
      setStatus('Answering')
      await connection.setRemoteDescription({ type: 'offer', sdp: message.sdp })
      await flushIce(connection)
      const answer = await connection.createAnswer()
      await connection.setLocalDescription(answer)
      sendSignal({ type: 'answer', sdp: answer.sdp })
      return
    }
    if (message.type === 'answer' && message.sdp) {
      await connection.setRemoteDescription({ type: 'answer', sdp: message.sdp })
      await flushIce(connection)
      return
    }
    if (message.type === 'ice' && message.candidate) {
      if (!remoteReady.current) {
        pendingIce.current.push(message.candidate)
        return
      }
      await connection.addIceCandidate(message.candidate)
      return
    }
    if (message.type === 'peer-left') {
      setStatus('The other person left. Waiting for them to rejoin.')
      if (remoteVideo.current) remoteVideo.current.srcObject = null
      connection.close()
      offerStarted.current = false
      remotePeerId.current = ''
      const stream = localStream.current
      if (stream) openPeer(stream)
      if (localChannel.current && localDemoSignaling) {
        localJoinTimer.current = setInterval(() => {
          localChannel.current?.postMessage({
            type: 'join',
            roomId,
            from: localPeerId.current,
            role,
          })
        }, 1200)
      }
    }
  }

  function joinLocalDemoRoom(connection: RTCPeerConnection) {
    if (typeof BroadcastChannel === 'undefined') {
      throw new Error('This browser does not support local interview rooms.')
    }

    localPeerId.current = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`
    const channel = new BroadcastChannel(`interviewsetu:${roomId}`)
    localChannel.current = channel
    setUsingLocalDemo(true)
    setJoined(true)
    setStatus('Waiting for the other local participant')

    channel.onmessage = (event: MessageEvent<SignalMessage>) => {
      const message = event.data
      if (
        !message ||
        message.roomId !== roomId ||
        message.from === localPeerId.current ||
        (message.to && message.to !== localPeerId.current)
      ) {
        return
      }

      if (message.type === 'join') {
        if (!message.from || remotePeerId.current) return
        remotePeerId.current = message.from
        if (localJoinTimer.current) clearInterval(localJoinTimer.current)
        channel.postMessage({
          type: 'peer-joined',
          from: localPeerId.current,
          to: message.from,
          youAreOfferer: message.from.localeCompare(localPeerId.current) < 0,
          roomId,
        })
        setStatus('Connecting to the other local participant')
        return
      }

      if (message.from) remotePeerId.current = message.from
      if (message.type === 'peer-joined' && localJoinTimer.current) {
        clearInterval(localJoinTimer.current)
      }
      const activeConnection = peer.current ?? connection
      handleSignal(message, activeConnection).catch((signalError) => {
        console.error('Local interview signaling failed.', signalError)
        setError('Could not establish the local video connection.')
      })
    }

    const announce = () =>
      channel.postMessage({
        type: 'join',
        roomId,
        from: localPeerId.current,
        role,
      })
    announce()
    localJoinTimer.current = setInterval(announce, 1200)
  }

  async function join() {
    setError('')
    setDownloadUrl('')
    offerStarted.current = false
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera and microphone access requires HTTPS or localhost.')
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true })
      localStream.current = stream
      cameraTrack.current = stream.getVideoTracks()[0] ?? null
      if (localVideo.current) localVideo.current.srcObject = stream
      const connection = openPeer(stream)
      if (localDemoSignaling) {
        joinLocalDemoRoom(connection)
        return
      }

      const ws = new WebSocket(signalUrl())
      socket.current = ws
      ws.onopen = () => {
        setJoined(true)
        setStatus('Waiting for the other person')
        ws.send(
          JSON.stringify({
            type: 'join',
            roomId,
            name,
            role,
            token: joinToken || undefined,
            userId: userId || undefined,
          }),
        )
      }
      ws.onmessage = (event) => {
        let message: SignalMessage
        try {
          message = JSON.parse(String(event.data)) as SignalMessage
        } catch {
          setError('The interview signaling service returned an invalid message.')
          return
        }
        if (message.type === 'error') {
          setError(message.error || 'Could not join this room')
          setStatus('Unable to join room')
          hangUp()
          setJoined(false)
          return
        }
        if (message.type === 'joined' && message.peers === 2) {
          setStatus('Someone is already here')
        }
        const active = peer.current ?? connection
        handleSignal(message, active).catch(() => setStatus('Call setup failed'))
      }
      ws.onerror = () => {
        setError('Could not connect to the interview signaling service.')
        setStatus('Signaling service unavailable')
        setJoined(false)
        hangUp()
      }
      ws.onclose = () => {
        if (localStream.current) {
          setStatus('Disconnected from the interview signaling service')
          setError('The signaling service disconnected. Check its URL and try again.')
          setJoined(false)
          hangUp()
        }
      }
    } catch (joinError) {
      hangUp()
      setJoined(false)
      setError(
        joinError instanceof Error
          ? joinError.message
          : 'Allow the camera and microphone in the browser, then try again.',
      )
    }
  }

  function toggleMic() {
    const next = !micOn
    localStream.current?.getAudioTracks().forEach((track) => {
      track.enabled = next
    })
    setMicOn(next)
  }

  function toggleCamera() {
    const next = !cameraOn
    if (cameraTrack.current) cameraTrack.current.enabled = next
    setCameraOn(next)
  }

  async function toggleShare() {
    const connection = peer.current
    const sender = connection?.getSenders().find((item) => item.track?.kind === 'video')
    if (!connection || !sender) return
    if (sharing) {
      if (cameraTrack.current) await sender.replaceTrack(cameraTrack.current)
      setSharing(false)
      return
    }
    try {
      const display = await navigator.mediaDevices.getDisplayMedia({ video: true })
      const [track] = display.getVideoTracks()
      if (!track) return
      await sender.replaceTrack(track)
      setSharing(true)
      track.onended = () => {
        if (cameraTrack.current) sender.replaceTrack(cameraTrack.current)
        setSharing(false)
      }
    } catch {
      setSharing(false)
    }
  }

  function toggleRecording() {
    if (recording) {
      recorder.current?.stop()
      setRecording(false)
      return
    }
    const mix = new MediaStream()
    for (const track of localStream.current?.getAudioTracks() ?? []) mix.addTrack(track)
    const remote = remoteVideo.current?.srcObject
    if (remote instanceof MediaStream) {
      for (const track of remote.getAudioTracks()) mix.addTrack(track)
      const [remoteVideoTrack] = remote.getVideoTracks()
      if (remoteVideoTrack) mix.addTrack(remoteVideoTrack)
    }
    const [localVideoTrack] = localStream.current?.getVideoTracks() ?? []
    if (mix.getVideoTracks().length === 0 && localVideoTrack) mix.addTrack(localVideoTrack)
    if (mix.getTracks().length === 0) return
    chunks.current = []
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
      ? 'video/webm;codecs=vp8,opus'
      : undefined
    const mediaRecorder = new MediaRecorder(mix, mimeType ? { mimeType } : undefined)
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.current.push(event.data)
    }
    mediaRecorder.onstop = () => {
      const blob = new Blob(chunks.current, { type: mediaRecorder.mimeType || 'video/webm' })
      setDownloadUrl(URL.createObjectURL(blob))
    }
    mediaRecorder.start()
    recorder.current = mediaRecorder
    setRecording(true)
  }

  function leave() {
    hangUp()
    setJoined(false)
    setStatus('Call ended')
    onLeave?.()
  }

  const shareLink = `/interview/${roomId}?role=${role === 'interviewer' ? 'candidate' : 'interviewer'}`

  return (
    <div className="flex min-h-[28rem] flex-col gap-3">
      <div className="relative min-h-72 flex-1 overflow-hidden rounded-2xl bg-surface-sunken">
        {/* Live peer video has no caption file; speech is the interview itself. */}
        {/* biome-ignore lint/a11y/useMediaCaption: live call, not a recorded clip */}
        <video
          ref={remoteVideo}
          autoPlay
          playsInline
          className="h-full min-h-72 w-full object-cover"
        />
        {!joined && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-sm font-semibold text-ink">Interview room {roomId}</p>
            <p className="max-w-md text-xs text-muted">
              You and the other person open this same room. Video and voice go directly between your
              browsers. This site only introduces the call.
            </p>
            {localDemoSignaling && (
              <p className="max-w-md rounded-xl border border-warning-border bg-warning-soft/50 px-3 py-2 text-xs font-semibold text-warning">
                Local demo mode connects tabs in this browser only. It is not available across
                devices.
              </p>
            )}
            {joinAllowed ? (
              <button
                type="button"
                onClick={join}
                className="min-h-11 rounded-xl bg-brand px-4 text-xs font-semibold text-inverse"
              >
                Start camera and join
              </button>
            ) : (
              <p className="max-w-md rounded-xl border border-warning-border bg-warning-soft/50 px-3 py-2 text-xs font-semibold text-warning">
                {joinBlockedReason || 'Join is locked until this booking is confirmed.'}
              </p>
            )}
          </div>
        )}
        <video
          ref={localVideo}
          autoPlay
          muted
          playsInline
          className="absolute right-3 bottom-3 h-28 w-40 rounded-xl border border-border bg-surface object-cover"
        />
        <p className="absolute top-3 left-3 rounded-lg bg-surface px-2 py-1 text-xs font-semibold text-ink">
          {status}
          {recording ? ' · Recording' : ''}
        </p>
      </div>
      {error && <p className="text-xs font-semibold text-danger">{error}</p>}
      {usingLocalDemo && (
        <p className="text-xs text-muted">
          Local demo signaling is active. Open the same room in another tab to test a second
          participant.
        </p>
      )}
      <p className="text-xs text-muted">
        Share this room:{' '}
        <a className="font-semibold text-brand-strong" href={shareLink}>
          {shareLink}
        </a>
      </p>
      {downloadUrl && (
        <a
          className="text-xs font-semibold text-brand-strong"
          href={downloadUrl}
          download={`${roomId}.webm`}
        >
          Download the recording
        </a>
      )}
      {joined && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleMic}
            className="min-h-11 rounded-xl border border-border px-3 text-xs font-semibold text-ink"
          >
            {micOn ? <Mic size={16} /> : <MicOff size={16} />} {micOn ? 'Mute' : 'Unmute'}
          </button>
          <button
            type="button"
            onClick={toggleCamera}
            className="min-h-11 rounded-xl border border-border px-3 text-xs font-semibold text-ink"
          >
            {cameraOn ? <Video size={16} /> : <VideoOff size={16} />}{' '}
            {cameraOn ? 'Stop video' : 'Start video'}
          </button>
          <button
            type="button"
            onClick={toggleShare}
            className="min-h-11 rounded-xl border border-border px-3 text-xs font-semibold text-ink"
          >
            <Monitor size={16} /> {sharing ? 'Stop sharing' : 'Share screen'}
          </button>
          <button
            type="button"
            onClick={toggleRecording}
            className="min-h-11 rounded-xl border border-border px-3 text-xs font-semibold text-ink"
          >
            {recording ? 'Stop recording' : 'Record'}
          </button>
          <button
            type="button"
            onClick={leave}
            className="min-h-11 rounded-xl bg-danger-solid px-3 text-xs font-semibold text-inverse"
          >
            <PhoneOff size={16} /> Leave
          </button>
        </div>
      )}
    </div>
  )
}
