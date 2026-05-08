export default function WaveformVisualizer({ status }) {
  const isIdle = status === 'idle';
  const isListening = status === 'listening';
  const isSpeaking = status === 'speaking';
  const isProcessing = status === 'processing';

  // Determine color based on the bot's current state
  let colorClass = 'bg-gray-700';
  if (isListening) colorClass = 'bg-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.5)]';
  if (isSpeaking) colorClass = 'bg-blue-400 shadow-[0_0_15px_rgba(96,165,250,0.5)]';
  if (isProcessing) colorClass = 'bg-purple-400 shadow-[0_0_15px_rgba(192,132,252,0.5)]';

  // CSS Keyframes for the smooth audio bounce
  const animationStyles = `
    @keyframes audioBounce {
      0%, 100% { transform: scaleY(0.3); }
      50% { transform: scaleY(1); }
    }
    @keyframes subtlePulse {
      0%, 100% { transform: scaleY(0.8); }
      50% { transform: scaleY(1); }
    }
  `;

  // We generate 7 bars for a professional look
  const bars = [1, 2, 3, 4, 5, 6, 7];

  return (
    <div className="flex items-center justify-center gap-1.5 h-32 w-full">
      <style>{animationStyles}</style>
      
      {bars.map((bar, index) => {
        // Vary the animation delay so they don't bounce all at the exact same time
        const delay = index * 0.15;
        
        let animation = 'none';
        if (isListening || isSpeaking) {
          animation = `audioBounce ${0.8 + (index % 3) * 0.2}s ease-in-out infinite ${delay}s`;
        } else if (isProcessing) {
          animation = `subtlePulse 1.5s ease-in-out infinite ${delay}s`;
        }

        return (
          <div
            key={index}
            className={`w-2.5 rounded-full transition-colors duration-500 ${colorClass}`}
            style={{
              height: '100%',
              animation: animation,
              transform: isIdle ? 'scaleY(0.1)' : 'scaleY(0.3)',
              transition: 'transform 0.3s ease, background-color 0.5s ease'
            }}
          />
        );
      })}
    </div>
  );
}