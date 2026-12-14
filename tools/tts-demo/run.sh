#!/usr/bin/env bash
# Erzeugt Hörproben mit Piper (Open Source, offline) und optional Gemini-TTS. Nur für den Stimmenvergleich.
set -uo pipefail
cd "$(dirname "$0")"
OUT=out; mkdir -p "$OUT"
pip install -q piper-tts >/dev/null
HF=https://huggingface.co/rhasspy/piper-voices/resolve/main
for lang in en de; do
  for v in $(jq -r ".voices.$lang[]" texts.json); do
    loc=${v%%-*}; fam=${loc%%_*}; rest=${v#*-}; name=${rest%-*}; q=${rest##*-}
    mkdir -p voices
    curl -sfL -o "voices/$v.onnx" "$HF/$fam/$loc/$name/$q/$v.onnx" && curl -sfL -o "voices/$v.onnx.json" "$HF/$fam/$loc/$name/$q/$v.onnx.json" || { echo "Stimme fehlt: $v"; continue; }
    jq -c ".$lang[]" texts.json | while read -r row; do
      id=$(echo "$row" | jq -r .id); t=$(echo "$row" | jq -r .text)
      echo "$t" | python3 -m piper -m "voices/$v.onnx" -f "/tmp/$v-$id.wav" >/dev/null 2>&1 && ffmpeg -loglevel error -y -i "/tmp/$v-$id.wav" -codec:a libmp3lame -q:a 4 "$OUT/piper-$v-$id.mp3" && echo "ok $v $id"
    done
  done
done
# Gemini-TTS (falls im Gratis-Kontingent verfügbar)
if [ -n "${GEMINI_API_KEY:-}" ]; then
  M=$(curl -s -H "x-goog-api-key: $GEMINI_API_KEY" "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200" | jq -r '.models[].name' | grep -i tts | head -1 | sed 's#models/##')
  echo "Gemini-TTS-Modell: ${M:-keins}"
  if [ -n "$M" ]; then
    for spec in "en:en1:Kore" "en:en2:Puck" "de:de1:Kore"; do
      IFS=: read -r lang id voice <<<"$spec"
      t=$(jq -r ".$lang[] | select(.id==\"$id\") | .text" texts.json)
      body=$(jq -n --arg t "$t" --arg v "$voice" '{contents:[{parts:[{text:$t}]}],generationConfig:{responseModalities:["AUDIO"],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:$v}}}}}')
      curl -s -H "x-goog-api-key: $GEMINI_API_KEY" -H 'content-type: application/json' -d "$body" "https://generativelanguage.googleapis.com/v1beta/models/$M:generateContent" > /tmp/g.json
      d=$(jq -r '.candidates[0].content.parts[0].inlineData.data // empty' /tmp/g.json)
      if [ -n "$d" ]; then echo "$d" | base64 -d > /tmp/g.pcm && ffmpeg -loglevel error -y -f s16le -ar 24000 -ac 1 -i /tmp/g.pcm -codec:a libmp3lame -q:a 4 "$OUT/gemini-$voice-$id.mp3" && echo "ok gemini $voice $id"
      else echo "Gemini-TTS Fehler: $(jq -c '.error // .' /tmp/g.json | head -c 300)"; fi
      sleep 7
    done
  fi
fi
ls -la "$OUT"
