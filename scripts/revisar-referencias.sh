#!/usr/bin/env bash
# Falla si algún archivo versionado o mensaje de commit menciona herramientas de IA o co-autoría.
set -euo pipefail
PATRON='(co-authored-by|claude|chatgpt|openai|copilot|anthropic|generated with|generado con ia|\bllm\b)'
if git ls-files | grep -v '^scripts/revisar-referencias.sh$' | xargs -r grep -l -i -E "$PATRON" 2>/dev/null; then
  echo "Referencias prohibidas en archivos (regla 10 de SKILL.md)"; exit 1
fi
if git log --format=%B -n 200 2>/dev/null | grep -i -E "$PATRON"; then
  echo "Referencias prohibidas en mensajes de commit"; exit 1
fi
echo "Sin referencias prohibidas"
