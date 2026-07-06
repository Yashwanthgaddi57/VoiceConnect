import { useEffect, useState } from 'react'

export const useAudioAnalyzer = (stream) => {
  const [isSpeaking, setIsSpeaking] = useState(false)

  useEffect(() => {
    if (!stream) return

    let audioContext
    let analyzer
    let microphone
    let intervalId

    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)()
      analyzer = audioContext.createAnalyser()
      microphone = audioContext.createMediaStreamSource(stream)

      analyzer.smoothingTimeConstant = 0.8
      analyzer.fftSize = 1024

      microphone.connect(analyzer)

      const bufferLength = analyzer.frequencyBinCount
      const dataArray = new Uint8Array(bufferLength)

      const checkAudioLevel = () => {
        analyzer.getByteFrequencyData(dataArray)

        const average = dataArray.reduce((a, b) => a + b) / bufferLength
        const threshold = 25 // Adjust sensitivity

        setIsSpeaking(average > threshold)
      }

      intervalId = setInterval(checkAudioLevel, 100)
    } catch (error) {
      console.error('Error setting up audio analyzer:', error)
    }

    return () => {
      if (intervalId) clearInterval(intervalId)
      if (microphone) microphone.disconnect()
      if (audioContext) audioContext.close()
    }
  }, [stream])

  return isSpeaking
}
