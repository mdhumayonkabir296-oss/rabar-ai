def process_text(t):
 if 'ভয়েস' in t: return '🎤 Voice Module'
 if 'ছবি' in t: return '🎨 Sketch Module'
 if 'হাত' in t: return '✋ Gesture Module'
 if 'টাচ' in t: return '👆 Touch Module'
 if 'সেন্সর' in t: return '🌡️ Environment Module'
 return f"আপনি বললেন: '{t}' — Brain v2 রেডি"
