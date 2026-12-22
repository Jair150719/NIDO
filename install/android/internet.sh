#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
export EXPO_PUBLIC_MODE=internet EXPO_NO_TELEMETRY=1 EXPO_NO_DOTENV=1
[[ "${EXPO_PUBLIC_SUPABASE_URL:-}" =~ ^https://[a-z0-9]{20}\.supabase\.co$ ]] || { echo 'Revisa la URL pública de Supabase.'; exit 1; }
[[ "${EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY:-}" =~ ^sb_publishable_[a-zA-Z0-9_-]+$ ]] || { echo 'Se requiere la clave publicable del proyecto.'; exit 1; }
node_modules/.bin/expo export -p web --output-dir build/internet
bash install/android/build.sh internet
